import type { RecipeTrials } from './auto-recipes';
interface Quote {
    key: string;
    label: string;
    amount: number;
    currency: number;
    swap?: {
        slotId: number;
        currentId: number;
        stock: number;
    };
}
export declare function makeGuard(auto: any, snapshot: any, scope?: {
    file: any;
    day: any;
}): {
    perform: (q: Quote, run: () => Promise<any>) => Promise<any>;
    availableCoins: () => Promise<number>;
    takeoutLeft: (currency: number) => number;
    report: () => {
        pending: {
            id: string;
            label: string;
            createdAt: number;
            message: string;
        }[];
        day: string;
        spent: number;
        vouchers: number;
        diamonds: number;
        runs: number;
        lastRunAt: number;
        lastMessage: string;
        paused: boolean;
    };
    acknowledge: (id: string) => {
        pending: {
            id: string;
            label: string;
            createdAt: number;
            message: string;
        }[];
        day: string;
        spent: number;
        vouchers: number;
        diamonds: number;
        runs: number;
        lastRunAt: number;
        lastMessage: string;
        paused: boolean;
    };
    finish: (message: string) => void;
    isPending: (key: string) => boolean;
    isSlotPending: (slotId: number) => boolean;
    mustSellOut: (slotId: number, dishId: number) => boolean;
    getTrials: (recipeId: number) => RecipeTrials;
    saveTrials: (recipeId: number, trials: RecipeTrials) => void;
};
export declare function automationReport(id?: string): any;
export declare function automationPreview(): any;
export {};
//# sourceMappingURL=auto-budget.d.ts.map