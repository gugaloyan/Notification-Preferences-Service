import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { Channel, Decision, DenyReason, NotificationType, Region } from '../../src/domain/types';

describe('Evaluation API (e2e)', () => {
  let app: INestApplication;
  const userId = `eval-user-${Date.now()}`;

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

  // Scenario 4: global policy blocks regardless of user preference
  describe('Scenario 4: global policy', () => {
    it('denies marketing_sms in EU due to global policy', async () => {
      const res = await request(app.getHttpServer())
        .post('/evaluate')
        .send({
          userId,
          notificationType: NotificationType.MARKETING_SMS,
          channel: Channel.SMS,
          region: Region.EU,
          datetime: '2026-05-21T21:30:00Z',
        })
        .expect(200);

      expect(res.body.decision).toBe(Decision.DENY);
      expect(res.body.reason).toBe(DenyReason.GLOBAL_POLICY);
    });

    it('allows marketing_sms in US (no policy for that region)', async () => {
      // first enable it (default is disabled)
      await request(app.getHttpServer())
        .post(`/users/${userId}/preferences`)
        .send({
          channels: [{ notificationType: NotificationType.MARKETING_SMS, channel: Channel.SMS, enabled: true }],
        });

      const res = await request(app.getHttpServer())
        .post('/evaluate')
        .send({
          userId,
          notificationType: NotificationType.MARKETING_SMS,
          channel: Channel.SMS,
          region: Region.US,
          datetime: '2026-05-21T14:00:00Z',
        })
        .expect(200);

      expect(res.body.decision).toBe(Decision.ALLOW);
    });
  });

  // Scenario 1: default deny for marketing types on new user
  describe('Scenario 1: defaults via evaluate', () => {
    const newUser = `new-eval-user-${Date.now()}`;

    it('denies marketing_email for new user (default is off)', async () => {
      const res = await request(app.getHttpServer())
        .post('/evaluate')
        .send({
          userId: newUser,
          notificationType: NotificationType.MARKETING_EMAIL,
          channel: Channel.EMAIL,
          region: Region.US,
          datetime: '2026-05-21T14:00:00Z',
        })
        .expect(200);

      expect(res.body.decision).toBe(Decision.DENY);
      expect(res.body.reason).toBe(DenyReason.DISABLED_DEFAULT);
    });

    it('allows transactional_email for new user (default is on)', async () => {
      const res = await request(app.getHttpServer())
        .post('/evaluate')
        .send({
          userId: newUser,
          notificationType: NotificationType.TRANSACTIONAL_EMAIL,
          channel: Channel.EMAIL,
          region: Region.US,
          datetime: '2026-05-21T14:00:00Z',
        })
        .expect(200);

      expect(res.body.decision).toBe(Decision.ALLOW);
    });
  });

  // Scenario 3: quiet hours via evaluate
  describe('Scenario 3: quiet hours via evaluate', () => {
    const quietUser = `quiet-user-${Date.now()}`;

    beforeAll(async () => {
      // set quiet hours 22:00–08:00 UTC and enable marketing push
      await request(app.getHttpServer())
        .post(`/users/${quietUser}/preferences`)
        .send({
          channels: [{ notificationType: NotificationType.MARKETING_PUSH, channel: Channel.PUSH, enabled: true }],
          quietHours: { startTime: '22:00', endTime: '08:00', timezone: 'UTC' },
        });
    });

    it('blocks marketing_push at 23:00 UTC (inside quiet hours)', async () => {
      const res = await request(app.getHttpServer())
        .post('/evaluate')
        .send({
          userId: quietUser,
          notificationType: NotificationType.MARKETING_PUSH,
          channel: Channel.PUSH,
          region: Region.US,
          datetime: '2026-05-21T23:00:00Z',
        })
        .expect(200);

      expect(res.body.decision).toBe(Decision.DENY);
      expect(res.body.reason).toBe(DenyReason.QUIET_HOURS);
    });

    it('allows transactional_push at 23:00 UTC (quiet hours exempt)', async () => {
      const res = await request(app.getHttpServer())
        .post('/evaluate')
        .send({
          userId: quietUser,
          notificationType: NotificationType.TRANSACTIONAL_PUSH,
          channel: Channel.PUSH,
          region: Region.US,
          datetime: '2026-05-21T23:00:00Z',
        })
        .expect(200);

      expect(res.body.decision).toBe(Decision.ALLOW);
    });

    it('allows marketing_push at 14:00 UTC (outside quiet hours)', async () => {
      const res = await request(app.getHttpServer())
        .post('/evaluate')
        .send({
          userId: quietUser,
          notificationType: NotificationType.MARKETING_PUSH,
          channel: Channel.PUSH,
          region: Region.US,
          datetime: '2026-05-21T14:00:00Z',
        })
        .expect(200);

      expect(res.body.decision).toBe(Decision.ALLOW);
    });
  });

  describe('validation', () => {
    it('rejects missing userId', async () => {
      await request(app.getHttpServer())
        .post('/evaluate')
        .send({
          notificationType: NotificationType.MARKETING_EMAIL,
          channel: Channel.EMAIL,
          region: Region.EU,
          datetime: '2026-05-21T14:00:00Z',
        })
        .expect(400);
    });

    it('rejects invalid datetime format', async () => {
      await request(app.getHttpServer())
        .post('/evaluate')
        .send({
          userId: 'u1',
          notificationType: NotificationType.MARKETING_EMAIL,
          channel: Channel.EMAIL,
          region: Region.EU,
          datetime: 'not-a-date',
        })
        .expect(400);
    });
  });
});
