import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type MatchDocument = HydratedDocument<Match>;

@Schema({ timestamps: true })
export class Match {
  @Prop({ required: true }) weekId!: string;
  @Prop({ required: true }) homeTeam!: string;
  @Prop({ required: true }) awayTeam!: string;
  @Prop({ required: true }) kickoff!: Date;

  @Prop({ default: 'scheduled' })
  status!: 'scheduled' | 'final';

  @Prop({
    type: {
      home: Number,
      away: Number,
    },
    default: null,
  })
  score?: { home: number; away: number };
}

export const MatchSchema = SchemaFactory.createForClass(Match);
MatchSchema.index({ weekId: 1, kickoff: 1 });
