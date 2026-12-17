import type { MindMapConfig } from '../mindMap';

export const TS_OOP_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'ts',
  rootTitle: 'TypeScript, OOP & Testing',
  title: 'TypeScript, Utility Types, OOP & Testing Mind Map',
  buttonLabel: 'TS Mind Map',
  shortLabel: 'TS Map',
  tooltip: 'Complete TypeScript type system, utility types, narrowing, OOP, and Vitest testing reference map',
  detailSectionLabel: 'Syntax, Types & Patterns',
  theme: {
    accent: '#3178C6',
    accentBorder: '#235A97',
    codeBg: '#EFF6FF',
    codeText: '#1E3A8A',
    codeBorder: '#93C5FD',
    palette: ['#3178C6', '#7C3AED', '#059669', '#D97706', '#0891B2']
  },
  categories: [
    {
      id: 'core_types',
      title: 'Core Types, Interfaces & Aliases',
      color: '#3178C6',
      description: 'Annotations, tuples, literal unions, interface vs type, and safe top/bottom types.',
      items: [
        {
          key: 'Primitives, Arrays & Tuples',
          label: 'Basic Annotations',
          summary: 'Annotate function boundaries clearly and let TypeScript infer local variables.',
          details: [
            { name: 'Primitives', values: 'string, number, boolean, bigint, symbol, null, undefined', note: 'Enable strictNullChecks so null/undefined must be handled explicitly' },
            { name: 'Arrays & Tuples', values: 'string[], readonly number[], [string, number]', note: 'Tuples enforce exact length and per-index types' },
            { name: 'unknown vs any vs never vs void', values: 'top / escape / bottom', note: 'Prefer unknown over any; never marks unreachable code or impossible states' }
          ],
          example: 'const pair: readonly [string, number] = ["retries", 3];\nfunction fail(msg: string): never { throw new Error(msg); }'
        },
        {
          key: 'interface vs type',
          label: 'Object Shapes, Unions & Intersections',
          summary: 'Use interface for extensible object/class contracts and type for unions, tuples, and mapped types.',
          details: [
            { name: 'interface User { id: number; name?: string; }', values: 'extends / implements', note: 'Supports optional (?) and readonly fields plus declaration merging' },
            { name: 'Union (A | B) & Intersection (A & B)', values: 'OR vs AND types', note: 'Literal unions ("idle" | "loading" | "done") replace brittle string enums' },
            { name: 'as const & satisfies', values: 'literal inference & validation', note: 'satisfies checks a value matches a type while preserving its narrowest literal type' }
          ],
          example: 'const ROUTES = { home: "/", docs: "/docs" } as const satisfies Record<string, string>;'
        }
      ]
    },
    {
      id: 'narrowing_generics',
      title: 'Narrowing, Generics & Keyof',
      color: '#7C3AED',
      description: 'Control-flow narrowing, discriminated unions, generic constraints, and indexed access types.',
      items: [
        {
          key: 'Discriminated Unions',
          label: 'Exhaustive Tagged States',
          summary: 'Attach a shared literal tag (kind/status/ok) so switch narrows every branch and never catches missing cases.',
          details: [
            { name: 'Tagged Variant', values: '{ ok: true; data: T } | { ok: false; error: string }', note: 'Eliminates impossible states like { loading: true, error: "fail" }' },
            { name: 'Exhaustive Check', values: 'const _exhaustive: never = state;', note: 'Compile-time error whenever a new union variant is forgotten in switch' }
          ],
          example: 'type Result<T> = { ok: true; data: T } | { ok: false; error: string };'
        },
        {
          key: 'Type Narrowing & Guards',
          label: 'typeof, instanceof, in & Type Predicates',
          summary: 'Prove runtime shapes to TypeScript without unsafe "as" assertions.',
          details: [
            { name: 'typeof x === "string" / Array.isArray(x)', values: 'primitive & array guards', note: 'Narrows unions inside if/else blocks automatically' },
            { name: '"prop" in obj / x instanceof Error', values: 'property & class guards', note: 'Distinguishes object variants and Error subclasses safely' },
            { name: 'function isUser(x: unknown): x is User', values: 'custom type predicate', note: 'Reusable runtime validator that narrows unknown in callers and Array.filter()' }
          ],
          example: 'function isError(val: unknown): val is Error {\n  return val instanceof Error;\n}'
        },
        {
          key: 'Generics, keyof & T[K]',
          label: 'Reusable Type-Safe Contracts',
          summary: 'Preserve caller types with type parameters <T> and constrain keys against real object properties.',
          details: [
            { name: '<T, K extends keyof T>', values: 'generic constraint', note: 'Prevents passing non-existent property names' },
            { name: 'Indexed Access T[K]', values: 'property lookup type', note: 'Returns the exact type of property K on T' },
            { name: 'typeof value', values: 'value -> type', note: 'Extracts a static type directly from an existing runtime config object' }
          ],
          example: 'function pluck<T, K extends keyof T>(item: T, key: K): T[K] {\n  return item[key];\n}'
        }
      ]
    },
    {
      id: 'utility_types',
      title: 'Built-In Utility Types',
      color: '#0891B2',
      description: 'Derive new types cleanly without duplicating interfaces.',
      items: [
        {
          key: 'Partial / Required / Readonly',
          label: 'Modifier Utilities',
          summary: 'Toggle optionality and immutability across all properties of an object type.',
          details: [
            { name: 'Partial<T>', values: 'all props optional', note: 'Ideal for PATCH update payloads: updateUser(id, patch: Partial<User>)' },
            { name: 'Required<T>', values: 'all props required', note: 'Removes ? modifiers after applying defaults' },
            { name: 'Readonly<T>', values: 'all props readonly', note: 'Prevents mutating state snapshots or config objects' }
          ],
          example: 'function patchUser(id: number, changes: Partial<User>): Readonly<User> { ... }'
        },
        {
          key: 'Pick / Omit / Record',
          label: 'Object Shape Utilities',
          summary: 'Slice, exclude, or construct typed dictionary shapes from existing types.',
          details: [
            { name: 'Pick<T, K>', values: 'keep subset of keys', note: 'e.g. Pick<User, "id" | "email"> for public API responses' },
            { name: 'Omit<T, K>', values: 'drop sensitive keys', note: 'e.g. Omit<User, "passwordHash"> to avoid leaking secrets' },
            { name: 'Record<K, V>', values: 'key-value map', note: 'e.g. Record<Role, string[]> ensures every union key is covered' }
          ],
          example: 'type PublicUser = Omit<User, "passwordHash">;\ntype RolePerms = Record<"viewer" | "admin", string[]>;'
        },
        {
          key: 'Exclude / Extract / ReturnType / Awaited',
          label: 'Union & Function Utilities',
          summary: 'Filter union members and inspect function signatures or resolved Promise values.',
          details: [
            { name: 'Exclude<U, T> / Extract<U, T>', values: 'filter unions', note: 'Remove or keep union members assignable to T' },
            { name: 'NonNullable<T>', values: 'strip null | undefined', note: 'Produces guaranteed defined type' },
            { name: 'ReturnType<F> / Parameters<F> / Awaited<P>', values: 'introspection', note: 'Derives types directly from existing functions and async return values' }
          ],
          example: 'type ApiData = Awaited<ReturnType<typeof fetchProfile>>;'
        }
      ]
    },
    {
      id: 'oop_patterns',
      title: 'Object-Oriented Programming (OOP)',
      color: '#D97706',
      description: 'Encapsulation, access modifiers, interfaces, abstract bases, and composition over inheritance.',
      items: [
        {
          key: 'class & Access Modifiers',
          label: 'Encapsulation & Constructors',
          summary: 'Bundle state and behavior cleanly while hiding internal invariants.',
          details: [
            { name: 'public / private / protected / #field', values: 'visibility', note: 'private is compile-time; #field enforces true runtime privacy in JS' },
            { name: 'Parameter Properties', values: 'constructor(private readonly id: string)', note: 'Declares and assigns class fields concisely in one place' },
            { name: 'get / set & static', values: 'accessors & class helpers', note: 'Validate writes in setters; attach factory methods on static' }
          ],
          example: 'class BankAccount {\n  #balance = 0;\n  deposit(amount: number) { if (amount > 0) this.#balance += amount; }\n  get balance() { return this.#balance; }\n}'
        },
        {
          key: 'implements / extends / abstract',
          label: 'Polymorphism & Composition',
          summary: 'Program against small interfaces and prefer composing helpers over deep inheritance chains.',
          details: [
            { name: 'implements Interface', values: 'contract check', note: 'Verifies a class provides every required method/property signature' },
            { name: 'abstract class', values: 'shared base', note: 'Cannot be instantiated directly; forces subclasses to implement abstract methods' },
            { name: 'Dependency Injection', values: 'constructor(private repo: UserRepo)', note: 'Pass interfaces in so tests can inject deterministic in-memory fakes' }
          ],
          example: 'interface Logger { log(msg: string): void; }\nclass Service { constructor(private logger: Logger) {} }'
        }
      ]
    },
    {
      id: 'testing_debugging',
      title: 'Automated Testing & TDD',
      color: '#059669',
      description: 'Deterministic unit tests, matchers, test doubles, fake timers, and Red-Green-Refactor cycles.',
      items: [
        {
          key: 'describe / it / expect',
          label: 'Arrange-Act-Assert & Matchers',
          summary: 'Structure every test into Arrange (setup), Act (call), and Assert (verify exact observable result).',
          details: [
            { name: 'toBe() vs toEqual()', values: 'strict === vs deep value', note: 'Use toBe for primitives/references and toEqual for objects/arrays' },
            { name: 'toThrow() / rejects.toThrow()', values: 'error assertions', note: 'Always wrap sync throwing calls in () => fn() inside expect()' },
            { name: 'Edge Cases First', values: 'empty, 0, null, boundaries', note: 'Test boundary inputs and invalid states before happy paths' }
          ],
          example: 'expect(() => divide(10, 0)).toThrow(/zero/i);\nexpect(applyDiscount(100, 20)).toBe(80);'
        },
        {
          key: 'vi.fn / vi.spyOn / Fake Timers',
          label: 'Isolation, Stubs & Async Tests',
          summary: 'Eliminate flakiness by replacing clocks, randomness, and network I/O with controlled doubles.',
          details: [
            { name: 'vi.fn() / vi.spyOn(obj, "method")', values: 'mocks & spies', note: 'Assert calls with toHaveBeenCalledWith(...) and restore in afterEach' },
            { name: 'vi.useFakeTimers() / advanceTimersByTime(ms)', values: 'deterministic time', note: 'Test debounce, throttle, and token expiry instantly without real sleeps' },
            { name: 'TDD Cycle', values: 'Red -> Green -> Refactor', note: 'Watch a test fail for the right reason before writing the minimal fix' }
          ],
          example: 'const fetchStub = vi.fn().mockResolvedValue({ ok: true });\nexpect(fetchStub).toHaveBeenCalledTimes(1);'
        }
      ]
    }
  ]
};
