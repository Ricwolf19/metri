import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockClient = vi.hoisted(() => ({
  sendVerificationEmail: vi.fn(),
}));
vi.mock('./auth-client', () => ({ authClient: mockClient }));

const { sendVerificationLink } = await import('./email-links');

beforeEach(() => {
  mockClient.sendVerificationEmail.mockReset();
});

describe('a new confirmation link', () => {
  it('asks for the normalized address', async () => {
    mockClient.sendVerificationEmail.mockResolvedValue({ data: { status: true }, error: null });
    await sendVerificationLink(' Ana@Example.com');
    expect(mockClient.sendVerificationEmail).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'ana@example.com' }),
    );
  });

  it('throws a refusal as AuthRejectedError, with its code', async () => {
    mockClient.sendVerificationEmail.mockResolvedValue({
      data: null,
      error: { status: 400, code: 'EMAIL_MISMATCH', message: 'Email mismatch' },
    });
    await expect(sendVerificationLink('ana@example.com')).rejects.toMatchObject({
      status: 400,
      code: 'EMAIL_MISMATCH',
    });
  });
});
