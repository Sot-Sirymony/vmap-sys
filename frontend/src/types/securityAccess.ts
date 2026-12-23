/** V24 (BRD 24.0.0): sign-in method settings. */

export type TwoFactorScope = 'PRIVILEGED' | 'EVERYONE';

export type OfferedSignInMethods = { password: boolean; google: boolean; biometric?: BiometricMode };

/** V91 (BRD 91.0.0, FR-91-04): who may use biometric sign-in now. */
export type BiometricMode = 'OFF' | 'ADMINS' | 'EVERYONE';

/** V91 (FR-91-05): every role is counted, as switch 1 off stops Admins too (D-91-8). */
export type BiometricUsage = { people: number; devices: number; openSessions: number; othersOpenSessions: number };

/** How many active non-Admin accounts a method affects (SA-FR-02). */
export type MethodUsage = { accounts: number; onlyWay: number; openSessions: number };

export type SecurityAccess = {
  passwordSignIn: boolean;
  googleSignIn: boolean;
  twoFactorScope: TwoFactorScope;
  /** Google is set up on the server (and step-up mail works). */
  googleAvailable: boolean;
  /** Admins only (D-24-2); roles with "View security log" read. */
  canChange: boolean;
  updatedAt: string;
  updatedBy: string | null;
  password: MethodUsage;
  google: MethodUsage;
  /** V91: switch 1, switch 2, whether the passkey address is set on the server, and the counts. */
  biometricSignIn?: boolean;
  biometricForUsers?: boolean;
  biometricAvailable?: boolean;
  biometric?: BiometricUsage;
};

export type SecurityAccessInput = {
  passwordSignIn: boolean;
  googleSignIn: boolean;
  twoFactorScope: TwoFactorScope;
  reason: string;
  /** V91: left out, a switch stays as it is. */
  biometricSignIn?: boolean;
  biometricForUsers?: boolean;
};
