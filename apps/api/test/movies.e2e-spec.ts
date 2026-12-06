import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from '../src/app';

describe('Movies DTO validation & i18n (Lesson 02)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('trims title and returns localized confirmation in English by default', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/movies/validate')
      .send({ title: '  Mắt biếc  ', releaseYear: 2019 })
      .expect(200)
      .expect({
        valid: true,
        message: 'Movie payload is valid.',
        data: { title: 'Mắt biếc', releaseYear: 2019 },
      });
  });

  it('returns Vietnamese confirmation when Accept-Language is vi', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/movies/validate')
      .set('Accept-Language', 'vi')
      .send({ title: 'Interstellar', releaseYear: 2014 })
      .expect(200)
      .expect({
        valid: true,
        message: 'Dữ liệu phim hợp lệ.',
        data: { title: 'Interstellar', releaseYear: 2014 },
      });
  });

  it('rejects whitespace-only title with localized 400 error in English and Vietnamese', async () => {
    const enRes = await request(app.getHttpServer())
      .post('/api/v1/movies/validate')
      .send({ title: '   ' })
      .expect(400);

    expect(enRes.body.message).toEqual(
      expect.arrayContaining([expect.stringContaining('title must not be empty')]),
    );

    const viRes = await request(app.getHttpServer())
      .post('/api/v1/movies/validate?lang=vi')
      .send({ title: '   ' })
      .expect(400);

    expect(viRes.body.message).toEqual(
      expect.arrayContaining([expect.stringContaining('title không được để trống')]),
    );
  });

  it('rejects out-of-range releaseYear with localized 400 error', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/movies/validate?lang=vi')
      .send({ title: 'Dune', releaseYear: 1700 })
      .expect(400);

    expect(res.body.message).toEqual(expect.arrayContaining([expect.stringContaining('1800')]));
  });

  it('trims catalogNumber preserving leading zeros and rejects values over 32 characters', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/movies/validate')
      .send({ title: 'Dune', catalogNumber: '  0012  ' })
      .expect(200)
      .expect({
        valid: true,
        message: 'Movie payload is valid.',
        data: { title: 'Dune', catalogNumber: '0012' },
      });

    const tooLong = '0'.repeat(33);

    const enRes = await request(app.getHttpServer())
      .post('/api/v1/movies/validate')
      .send({ title: 'Dune', catalogNumber: tooLong })
      .expect(400);
    expect(enRes.body.message).toEqual(
      expect.arrayContaining(['Catalog number must not be longer than 32 characters.']),
    );

    const viRes = await request(app.getHttpServer())
      .post('/api/v1/movies/validate?lang=vi')
      .send({ title: 'Dune', catalogNumber: tooLong })
      .expect(400);
    expect(viRes.body.message).toEqual(
      expect.arrayContaining(['Mã số đĩa không được dài hơn 32 ký tự.']),
    );
  });

  it('rejects unknown extra properties (forbidNonWhitelisted)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/movies/validate')
      .send({ title: 'Dune', unexpectedField: true })
      .expect(400);
  });

  it('falls back to English when an unsupported locale is requested', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/movies/validate?lang=fr')
      .send({ title: 'Arrival' })
      .expect(200)
      .expect({
        valid: true,
        message: 'Movie payload is valid.',
        data: { title: 'Arrival' },
      });
  });

  it('validates query params and returns localized 404 for unknown movie slug', async () => {
    const enNotFound = await request(app.getHttpServer())
      .get('/api/v1/movies/preview/unknown-movie')
      .expect(404);
    expect(enNotFound.body.message).toBe('Movie "unknown-movie" was not found.');

    const viNotFound = await request(app.getHttpServer())
      .get('/api/v1/movies/preview/unknown-movie?lang=vi')
      .expect(404);
    expect(viNotFound.body.message).toBe('Không tìm thấy phim "unknown-movie".');

    await request(app.getHttpServer())
      .get('/api/v1/movies/preview/interstellar?year=not-a-number')
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/movies/preview/interstellar?year=2014')
      .expect(200)
      .expect({
        slug: 'interstellar',
        title: 'Interstellar',
        releaseYear: 2014,
        requestedYear: 2014,
      });
  });
});
