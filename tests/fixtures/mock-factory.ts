import { faker } from '@faker-js/faker';

/**
 * MockFactory - Simple factory for creating mock objects from fixture classes.
 * Similar to mockingbird's MockFactory pattern.
 */
export class MockFactory<T extends object> {
    private fixtureClass: new () => T;

    constructor(fixtureClass: new () => T) {
        this.fixtureClass = fixtureClass;
    }

    /**
     * Create a single instance of the fixture.
     */
    one(overrides?: Partial<T>): T {
        const instance = new this.fixtureClass();
        if (overrides) {
            Object.assign(instance, overrides);
        }
        return instance;
    }

    /**
     * Create multiple instances of the fixture.
     */
    many(count: number, overrides?: Partial<T>): T[] {
        return Array.from({ length: count }, () => this.one(overrides));
    }

    /**
     * Create instance with all properties as undefined (for validation testing).
     */
    empty(): Partial<T> {
        return {} as Partial<T>;
    }
}

/**
 * Helper function to create a MockFactory instance.
 */
export function createMockFactory<T extends object>(fixtureClass: new () => T): MockFactory<T> {
    return new MockFactory(fixtureClass);
}

// Re-export faker for convenience
export { faker };
