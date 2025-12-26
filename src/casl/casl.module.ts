import { Module } from '@nestjs/common';
import { CastAbilityService } from './cast-ability/cast-ability.service';

@Module({
  providers: [CastAbilityService],
  exports: [CastAbilityService],
})
export class CaslModule {}
