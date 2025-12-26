import { AbilityBuilder, PureAbility } from '@casl/ability';
import { createPrismaAbility, PrismaQuery, Subjects } from '@casl/prisma';
import { Injectable, Scope } from '@nestjs/common';
import { User, Role } from 'generated/prisma/browser';

export type PermActions = 'manage' | 'create' | 'read' | 'update' | 'delete';

export type PermissionResource = Subjects<{ User: User; }>;

export type AppAbility = PureAbility<
  [PermActions, PermissionResource],
  PrismaQuery
>;

export type DefinePermissions = (
  user: User,
  builder: AbilityBuilder<AppAbility>,
) => void;

const rolePermissions: Record<Role, DefinePermissions> = {
  ADMIN(user, { can }) {
    can('manage', 'User');
  },
  USER(user, { can }) {
    // allow user to read/update their own user record
    can('create', 'User');
    can('read', 'User', { id: user.id });
    can('update', 'User', { id: user.id });
  },
};

@Injectable({ scope: Scope.REQUEST })
export class CastAbilityService {
  ability: AppAbility;

  createForUser(user: User) {
    const builder = new AbilityBuilder<AppAbility>(createPrismaAbility);
    const define = rolePermissions[user.role as Role] ?? rolePermissions.USER;
    define(user, builder);
    this.ability = builder.build();
    return this.ability;
  }
}