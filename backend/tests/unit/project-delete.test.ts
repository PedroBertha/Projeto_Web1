import request from 'supertest'
import { describe, expect, it } from 'vitest'
import {
  ALL_PERMISSIONS,
  canDeleteProject,
  type Membership,
} from '../../src/modules/projects/project-access.js'
import { app } from '../helpers/test-app.js'

const admin = (userId: number): Membership => ({
  userId,
  role: 'ADMIN',
  permissions: ALL_PERMISSIONS,
})
const member = (userId: number): Membership => ({
  userId,
  role: 'MEMBER',
  permissions: [],
})

describe('Quem pode excluir o projeto', () => {
  it('o criador pode', () => {
    expect(canDeleteProject(admin(1), 1)).toBe(true)
  })

  it('outro ADMIN não pode', () => {
    expect(canDeleteProject(admin(2), 1)).toBe(false)
  })

  it('um MEMBER não pode', () => {
    expect(canDeleteProject(member(2), 1)).toBe(false)
  })

  it('sem criador (conta apagada), só ADMIN pode', () => {
    expect(canDeleteProject(admin(2), null)).toBe(true)
    expect(canDeleteProject(member(3), null)).toBe(false)
  })
})

describe('DELETE /api/projects/:projectId', () => {
  it('exige sessão', async () => {
    const response = await request(app).delete(
      '/api/projects/550e8400-e29b-41d4-a716-446655440000',
    )
    expect(response.status).toBe(401)
  })
})
