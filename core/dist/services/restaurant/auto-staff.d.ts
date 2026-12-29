export declare const AUTO_STAFF: unique symbol;
export declare function employmentId(value: unknown): string;
export declare function recordManualHire(target: any, reply: any): void;
export declare function verifyOffer(target: any, policy: any, rpc: any): Promise<void>;
export declare function confirmHire(target: any, reply: any, policy: any): void;
export declare function autoHire(auto: any, guard: any): Promise<{
    changed: boolean;
    detail: any;
}>;
export declare function autoClaimWage(guard: any): Promise<{
    changed: boolean;
    detail: any;
}>;
//# sourceMappingURL=auto-staff.d.ts.map