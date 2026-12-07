import { describe, expect, it } from 'vitest'
import { attachmentDescriptionSchema } from '../../src/modules/attachments/attachments.schemas.js'
import {
  cleanFileName,
  cleanMimeType,
  detectImageType,
} from '../../src/storage/uploads.js'

describe('cleanFileName', () => {
  it('mantém acentos e espaços', () => {
    expect(cleanFileName('Relatório final.pdf')).toBe('Relatório final.pdf')
  })

  it('remove pastas e caracteres de controle', () => {
    expect(cleanFileName('../../etc/passwd')).toBe('passwd')
    expect(cleanFileName('C:\\Users\\pedro\\nota.txt')).toBe('nota.txt')
    expect(cleanFileName('a\u0000b\nc.txt')).toBe('abc.txt')
  })

  it('usa "arquivo" quando sobra nome vazio e corta em 255', () => {
    expect(cleanFileName('   ')).toBe('arquivo')
    expect(cleanFileName(`${'a'.repeat(300)}.txt`)).toHaveLength(255)
  })
})

describe('cleanMimeType', () => {
  it('aceita tipos válidos em minúsculas', () => {
    expect(cleanMimeType('Application/PDF')).toBe('application/pdf')
    expect(
      cleanMimeType(
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ),
    ).toBe(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    )
  })

  it('troca vazio ou malformado por binário', () => {
    expect(cleanMimeType('')).toBe('application/octet-stream')
    expect(cleanMimeType(undefined)).toBe('application/octet-stream')
    expect(cleanMimeType('text/html; charset=utf-8')).toBe(
      'application/octet-stream',
    )
  })
})

describe('detectImageType', () => {
  it('reconhece JPEG, PNG, GIF e WebP pelos primeiros bytes', () => {
    expect(detectImageType(Uint8Array.from([0xff, 0xd8, 0xff, 0xdb]))).toBe(
      'image/jpeg',
    )
    expect(
      detectImageType(
        Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
    ).toBe('image/png')
    expect(detectImageType(Buffer.from('GIF89a'))).toBe('image/gif')
    expect(detectImageType(Buffer.from('RIFF\0\0\0\0WEBPVP8 '))).toBe(
      'image/webp',
    )
  })

  it('recusa SVG, PDF e texto', () => {
    expect(detectImageType(Buffer.from('<svg/>'))).toBeNull()
    expect(detectImageType(Buffer.from('%PDF-1.7'))).toBeNull()
    expect(detectImageType(new Uint8Array())).toBeNull()
  })
})

describe('attachmentDescriptionSchema', () => {
  it('apara espaços e troca vazio por null', () => {
    expect(attachmentDescriptionSchema.parse('  Contrato assinado ')).toBe(
      'Contrato assinado',
    )
    expect(attachmentDescriptionSchema.parse('   ')).toBeNull()
  })

  it('aceita até 500 caracteres', () => {
    expect(attachmentDescriptionSchema.safeParse('a'.repeat(500)).success).toBe(
      true,
    )
    expect(attachmentDescriptionSchema.safeParse('a'.repeat(501)).success).toBe(
      false,
    )
  })
})
