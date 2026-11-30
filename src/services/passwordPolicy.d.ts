export interface PasswordRuleCheck {
  id: string;
  label: string;
  passed: boolean;
}

export interface PasswordEvaluation {
  valid: boolean;
  characterClasses: number;
  checks: PasswordRuleCheck[];
  errors: string[];
}

export declare function evaluatePrivateStatePassword(password: string): PasswordEvaluation;
