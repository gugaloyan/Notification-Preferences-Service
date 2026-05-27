import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { Channel, NotificationType } from '../../src/domain/types';

// Requires a running PostgreSQL instance (see docker-compose.yml)
// Set TEST_DB_NAME env var to use a separate test database

describe('Preferences API (e2e)', () => {
  let app: INestApplication;
  const userId = `test-user-${Date.now()}`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // Scenario 1: new user gets defaults
  describe('Scenario 1: new user defaults', () => {
    it('GET /users/:id/preferences returns defaults for a brand-new user', async () => {
      const res = await request(app.getHttpServer())
        .get(`/users/${userId}/preferences`)
        .expect(200);

      const prefs = res.body.preferences as Array<{ notificationType: string; channel: string; enabled: boolean; source: string }>;

      const transactionalEmail = prefs.find(
        (p) => p.notificationType === NotificationType.TRANSACTIONAL_EMAIL && p.channel === Channel.EMAIL,
      );
      const marketingEmail = prefs.find(
        (p) => p.notificationType === NotificationType.MARKETING_EMAIL && p.channel === Channel.EMAIL,
      );

      expect(transactionalEmail?.enabled).toBe(true);
      expect(transactionalEmail?.source).toBe('default');
      expect(marketingEmail?.enabled).toBe(false);
      expect(marketingEmail?.source).toBe('default');
    });
  });

  // Scenario 2: user changes settings
  describe('Scenario 2: user preference overrides default', () => {
    it('POST then GET reflects the change; other prefs unaffected', async () => {
      // Disable marketing email
      await request(app.getHttpServer())
        .post(`/users/${userId}/preferences`)
        .send({
          channels: [
            { notificationType: NotificationType.MARKETING_EMAIL, channel: Channel.EMAIL, enabled: false },
          ],
        })
        .expect(200);

      const res = await request(app.getHttpServer())
        .get(`/users/${userId}/preferences`)
        .expect(200);

      const prefs = res.body.preferences;

      const marketingEmail = prefs.find(
        (p: { notificationType: string; channel: string }) =>
          p.notificationType === NotificationType.MARKETING_EMAIL && p.channel === Channel.EMAIL,
      );
      const transactionalEmail = prefs.find(
        (p: { notificationType: string; channel: string }) =>
          p.notificationType === NotificationType.TRANSACTIONAL_EMAIL && p.channel === Channel.EMAIL,
      );

      expect(marketingEmail?.enabled).toBe(false);
      expect(marketingEmail?.source).toBe('user');
      expect(transactionalEmail?.enabled).toBe(true); // untouched
    });
  });

  // Scenario 3: quiet hours
  describe('Scenario 3: quiet hours config round-trip', () => {
    it('stores quiet hours and returns them in GET', async () => {
      await request(app.getHttpServer())
        .post(`/users/${userId}/preferences`)
        .send({
          quietHours: { startTime: '22:00', endTime: '08:00', timezone: 'Europe/Moscow' },
        })
        .expect(200);

      const res = await request(app.getHttpServer())
        .get(`/users/${userId}/preferences`)
        .expect(200);

      expect(res.body.quietHours).toMatchObject({
        startTime: '22:00',
        endTime: '08:00',
        timezone: 'Europe/Moscow',
      });
    });

    it('can remove quiet hours by sending null', async () => {
      await request(app.getHttpServer())
        .post(`/users/${userId}/preferences`)
        .send({ quietHours: null })
        .expect(200);

      const res = await request(app.getHttpServer())
        .get(`/users/${userId}/preferences`)
        .expect(200);

      expect(res.body.quietHours).toBeNull();
    });
  });

  // Scenario 5: idempotency
  describe('Scenario 5: idempotency', () => {
    const uniqueUser = `idem-user-${Date.now()}`;

    it('disabling marketing_email twice yields same result as once', async () => {
      const payload = {
        channels: [
          { notificationType: NotificationType.MARKETING_EMAIL, channel: Channel.EMAIL, enabled: false },
        ],
      };

      await request(app.getHttpServer()).post(`/users/${uniqueUser}/preferences`).send(payload).expect(200);
      await request(app.getHttpServer()).post(`/users/${uniqueUser}/preferences`).send(payload).expect(200);

      const res = await request(app.getHttpServer())
        .get(`/users/${uniqueUser}/preferences`)
        .expect(200);

      const marketingEmail = res.body.preferences.find(
        (p: { notificationType: string; channel: string }) =>
          p.notificationType === NotificationType.MARKETING_EMAIL && p.channel === Channel.EMAIL,
      );
      expect(marketingEmail?.enabled).toBe(false);
      expect(marketingEmail?.source).toBe('user');
    });
  });

  describe('validation', () => {
    it('rejects invalid notificationType', async () => {
      await request(app.getHttpServer())
        .post(`/users/${userId}/preferences`)
        .send({ channels: [{ notificationType: 'invalid_type', channel: 'email', enabled: true }] })
        .expect(400);
    });
  });
});
