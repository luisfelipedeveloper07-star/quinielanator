import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Pick {
  @Prop({ required: true }) weekId!: string;
  @Prop({ required: true }) matchId!: string;

  @Prop({ required: true }) userId!: string;

  @Prop({
    type: {
      home: { type: Number, required: true },
      away: { type: Number, required: true },
    },
    required: true,
  })
  guess!: { home: number; away: number };
}

export const PickSchema = SchemaFactory.createForClass(Pick);

// One pick per (weekId, matchId, userId)
PickSchema.index({ weekId: 1, matchId: 1, userId: 1 }, { unique: true });
PickSchema.index({ weekId: 1, userId: 1 });
