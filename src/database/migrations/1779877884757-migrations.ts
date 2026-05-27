import { MigrationInterface, QueryRunner } from "typeorm";

export class Migrations1779877884757 implements MigrationInterface {
    name = 'Migrations1779877884757'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "default_preferences" DROP CONSTRAINT "uq_default_pref"`);
        await queryRunner.query(`ALTER TABLE "user_preferences" DROP CONSTRAINT "uq_user_pref"`);
        await queryRunner.query(`ALTER TABLE "global_policies" DROP CONSTRAINT "uq_global_policy"`);
        await queryRunner.query(`ALTER TABLE "user_preferences" ALTER COLUMN "updated_at" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "default_preferences" ADD CONSTRAINT "UQ_cdf421cc2fb1c497ed13ffa175e" UNIQUE ("notification_type", "channel")`);
        await queryRunner.query(`ALTER TABLE "user_preferences" ADD CONSTRAINT "UQ_29a6be5cc397d177baa930680a5" UNIQUE ("user_id", "notification_type", "channel")`);
        await queryRunner.query(`ALTER TABLE "global_policies" ADD CONSTRAINT "UQ_852130d1fd1f306956b5847ec9a" UNIQUE ("notification_type", "channel", "region")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "global_policies" DROP CONSTRAINT "UQ_852130d1fd1f306956b5847ec9a"`);
        await queryRunner.query(`ALTER TABLE "user_preferences" DROP CONSTRAINT "UQ_29a6be5cc397d177baa930680a5"`);
        await queryRunner.query(`ALTER TABLE "default_preferences" DROP CONSTRAINT "UQ_cdf421cc2fb1c497ed13ffa175e"`);
        await queryRunner.query(`ALTER TABLE "user_preferences" ALTER COLUMN "updated_at" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "global_policies" ADD CONSTRAINT "uq_global_policy" UNIQUE ("notification_type", "channel", "region")`);
        await queryRunner.query(`ALTER TABLE "user_preferences" ADD CONSTRAINT "uq_user_pref" UNIQUE ("user_id", "notification_type", "channel")`);
        await queryRunner.query(`ALTER TABLE "default_preferences" ADD CONSTRAINT "uq_default_pref" UNIQUE ("notification_type", "channel")`);
    }

}
