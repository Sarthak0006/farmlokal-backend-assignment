declare module 'opossum' {
    import { EventEmitter } from 'events';

    interface CircuitBreakerOptions {
        timeout?: number;
        errorThresholdPercentage?: number;
        resetTimeout?: number;
        rollingCountTimeout?: number;
        rollingCountBuckets?: number;
        name?: string;
        group?: string;
    }

    interface CircuitBreakerStatus {
        stats: any;
        open: boolean;
        halfOpen: boolean;
        closed: boolean;
        name: string;
        group: string;
    }

    class CircuitBreaker<TI extends unknown[] = any[], TR = any> extends EventEmitter {
        constructor(action: (...args: TI) => Promise<TR>, options?: CircuitBreakerOptions);

        fire(...args: TI): Promise<TR>;
        fallback(callback: (...args: TI) => TR | Promise<TR>): this;

        open(): void;
        close(): void;

        status: CircuitBreakerStatus;
    }

    export = CircuitBreaker;
}
