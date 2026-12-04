import { z } from 'zod'
import {
  projectPermissionValues,
  projectRoleValues,
} from '../invitations/invitations.schemas.js'

const memberParams = z.strictObject({
  projectId: z.uuid(),
  userId: z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.number().int().positive().max(2_147_483_647)),
})

// Muda o papel e/ou as permissões de um membro. ADMIN tem todas as
// permissões, então a lista só vale para MEMBER.
export const updateMemberSchema = z.object({
  params: memberParams,
  body: z
    .strictObject({
      role: z.enum(projectRoleValues).optional(),
      permissions: z
        .array(z.enum(projectPermissionValues))
        .refine((list) => new Set(list).size === list.length)
        .optional(),
    })
    .refine(
      (body) => body.role !== undefined || body.permissions !== undefined,
      'Informe ao menos um campo.',
    ),
})

// Remove alguém do projeto (ADMIN) ou sai do projeto (o próprio membro).
export const removeMemberSchema = z.object({ params: memberParams })

export type UpdateMemberInput = z.output<typeof updateMemberSchema>['body']
