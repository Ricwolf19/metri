import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockClient = vi.hoisted(() => ({
  sendVerificationEmail: vi.fn(),
  requestPasswordReset: vi.fn(),
}));
vi.mock('./auth-client', () => ({ authClient: mockClient }));

const { AuthRejectedError } = await import('./auth-errors');
const { resetPasswordPath, sendResetLink, sendVerificationLink } = await import('./email-links');

beforeEach(() => {
  mockClient.sendVerificationEmail.mockReset();
  mockClient.requestPasswordReset.mockReset();
});

describe('the reset link', () => {
  it("lands on metrifitness.com's reset page in the app's language", () => {
    expect(resetPasswordPath('en')).toBe('/reset-password');
    expect(resetPasswordPath('es')).toBe('/es/restablecer-contrasena');
  });

  it('asks for the normalized address, with that page to land on', async () => {
    mockClient.requestPasswordReset.mockResolvedValue({ data: { status: true }, error: null });
    await sendResetLink('  Ana@Example.com ', 'es');
    expect(mockClient.requestPasswordReset).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'ana@example.com',
        redirectTo: '/es/restablecer-contrasena',
      }),
    );
  });

  it('throws the refusal with the wait the server asked for', async () => {
    mockClient.requestPasswordReset.mockImplementation(
      async ({
        fetchOptions,
      }: {
        fetchOptions: { onError: (c: { response: Response }) => void };
      }) => {
        fetchOptions.onError({
          response: new Response('{}', { status: 429, headers: { 'X-Retry-After': '1800' } }),
        });
        return { data: null, error: { status: 429, message: 'Too many requests.' } };
      },
    );
    const thrown = await sendResetLink('ana@example.com', 'en').catch((e: unknown) => e);
    expect(thrown).toBeInstanceOf(AuthRejectedError);
    expect(thrown).toMatchObject({ status: 429, retryAfter: 1800 });
  });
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
