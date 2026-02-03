import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User } from './user.schema';
import { ProvisionUserDto } from './dto';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly model: Model<User>) { }

  // Lo llama Auth0 Action
  async provision(dto: ProvisionUserDto) {
    const { auth0Sub, displayName, email } = dto;

    const user = await this.model.findOneAndUpdate(
      { auth0Sub }, // 🔑 clave única real
      {
        $setOnInsert: {
          auth0Sub,
          email,
        },
        $set: {
          displayName,
        },
      },
      {
        upsert: true,
        new: true,
      },
    );

    return {
      mongoUserId: user._id.toString(),
      displayName: user.displayName,
    };
  }


  async resolve(ids: string[]) {
    if (!ids.length) return [];
    return this.model.find({ userId: { $in: ids } }).lean();
  }

  async resolveByIds(ids: string[]) {
    const objIds = ids
      .map((id) => {
        try {
          return new Types.ObjectId(id);
        } catch {
          return null;
        }
      })
      .filter((x): x is Types.ObjectId => Boolean(x));

    if (!objIds.length) return [];

    // OJO: aquí buscamos por _id
    return this.model.find({ _id: { $in: objIds } }).lean();
  }

}
