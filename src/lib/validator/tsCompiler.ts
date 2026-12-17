import ts from 'typescript';

export interface TsDiagnostic {
  from: number;
  to: number;
  message: string;
}

export interface TsCheckResult {
  passed: boolean;
  diagnostics: string[];
  compiledJs: string;
}

const VIRTUAL_LIB_NAME = 'learnnishkaam.lib.d.ts';

/**
 * Compact virtual standard library declarations for offline in-browser TypeScript
 * checking without bundling full Node/DOM .d.ts files.
 */
const VIRTUAL_LIB_SOURCE = `
interface PropertyDescriptor {
  configurable?: boolean;
  enumerable?: boolean;
  value?: any;
  writable?: boolean;
  get?(): any;
  set?(v: any): void;
}
type PropertyKey = string | number | symbol;
interface Symbol { readonly description: string | undefined; toString(): string; valueOf(): symbol; }
interface SymbolConstructor { readonly iterator: unique symbol; readonly asyncIterator: unique symbol; readonly toStringTag: unique symbol; (description?: string | number): symbol; }
declare var Symbol: SymbolConstructor;

interface IteratorResult<T, TReturn = any> { done?: boolean; value: T; }
interface Iterator<T, TReturn = any, TNext = undefined> { next(...args: [] | [TNext]): IteratorResult<T, TReturn>; }
interface Iterable<T> { [Symbol.iterator](): Iterator<T>; }
interface IterableIterator<T> extends Iterator<T> { [Symbol.iterator](): IterableIterator<T>; }

interface Object {
  constructor: Function;
  toString(): string;
  valueOf(): Object;
  hasOwnProperty(v: PropertyKey): boolean;
}
interface ObjectConstructor {
  readonly prototype: Object;
  new (value?: any): Object;
  (value?: any): any;
  keys(o: object): string[];
  values<T>(o: { [s: string]: T } | ArrayLike<T>): T[];
  values(o: {}): any[];
  entries<T>(o: { [s: string]: T } | ArrayLike<T>): [string, T][];
  entries(o: {}): [string, any][];
  fromEntries<T = any>(entries: Iterable<readonly [PropertyKey, T]>): { [k: string]: T };
  assign<T extends {}, U>(target: T, source: U): T & U;
  assign<T extends {}, U, V>(target: T, source1: U, source2: V): T & U & V;
  assign(target: object, ...sources: any[]): any;
  freeze<T>(o: T): Readonly<T>;
  create(o: object | null): any;
  hasOwn(o: object, v: PropertyKey): boolean;
  is(value1: any, value2: any): boolean;
  defineProperty<T>(o: T, p: PropertyKey, attributes: PropertyDescriptor): T;
}
declare var Object: ObjectConstructor;

interface Function {
  apply(this: Function, thisArg: any, argArray?: any): any;
  call(this: Function, thisArg: any, ...argArray: any[]): any;
  bind(this: Function, thisArg: any, ...argArray: any[]): any;
  readonly length: number;
  readonly name: string;
}
interface CallableFunction extends Function {}
interface NewableFunction extends Function {}
interface IArguments { length: number; [index: number]: any; [Symbol.iterator](): IterableIterator<any>; }

interface Boolean { valueOf(): boolean; toString(): string; }
interface BooleanConstructor { new (value?: any): Boolean; (value?: any): boolean; }
declare var Boolean: BooleanConstructor;

interface Number {
  toString(radix?: number): string;
  toFixed(fractionDigits?: number): string;
  toPrecision(precision?: number): string;
  valueOf(): number;
}
interface NumberConstructor {
  new (value?: any): Number;
  (value?: any): number;
  readonly MAX_VALUE: number;
  readonly MIN_VALUE: number;
  readonly NaN: number;
  readonly POSITIVE_INFINITY: number;
  readonly NEGATIVE_INFINITY: number;
  readonly MAX_SAFE_INTEGER: number;
  readonly MIN_SAFE_INTEGER: number;
  isNaN(number: unknown): boolean;
  isFinite(number: unknown): boolean;
  isInteger(number: unknown): boolean;
  parseInt(string: string, radix?: number): number;
  parseFloat(string: string): number;
}
declare var Number: NumberConstructor;

interface String {
  readonly length: number;
  readonly [index: number]: string;
  [Symbol.iterator](): IterableIterator<string>;
  charAt(pos: number): string;
  charCodeAt(index: number): number;
  at(index: number): string | undefined;
  concat(...strings: string[]): string;
  indexOf(searchString: string, position?: number): number;
  lastIndexOf(searchString: string, position?: number): number;
  includes(searchString: string, position?: number): boolean;
  startsWith(searchString: string, position?: number): boolean;
  endsWith(searchString: string, endPosition?: number): boolean;
  slice(start?: number, end?: number): string;
  substring(start: number, end?: number): string;
  split(separator: string | RegExp, limit?: number): string[];
  toLowerCase(): string;
  toUpperCase(): string;
  trim(): string;
  trimStart(): string;
  trimEnd(): string;
  padStart(maxLength: number, fillString?: string): string;
  padEnd(maxLength: number, fillString?: string): string;
  repeat(count: number): string;
  replace(searchValue: string | RegExp, replaceValue: string | ((substring: string, ...args: any[]) => string)): string;
  replaceAll(searchValue: string | RegExp, replaceValue: string | ((substring: string, ...args: any[]) => string)): string;
  match(matcher: string | RegExp): RegExpMatchArray | null;
  search(regexp: string | RegExp): number;
  localeCompare(that: string): number;
}
interface StringConstructor {
  new (value?: any): String;
  (value?: any): string;
  fromCharCode(...codes: number[]): string;
}
declare var String: StringConstructor;

interface RegExpMatchArray extends Array<string> { index?: number; input?: string; groups?: Record<string, string>; }
interface RegExpExecArray extends Array<string> { index: number; input: string; groups?: Record<string, string>; }
interface RegExp {
  exec(string: string): RegExpExecArray | null;
  test(string: string): boolean;
  readonly source: string;
  readonly flags: string;
  lastIndex: number;
}
interface RegExpConstructor { new (pattern: RegExp | string, flags?: string): RegExp; (pattern: RegExp | string, flags?: string): RegExp; }
declare var RegExp: RegExpConstructor;

interface ArrayLike<T> { readonly length: number; readonly [n: number]: T; }
interface ReadonlyArray<T> {
  readonly length: number;
  readonly [n: number]: T;
  [Symbol.iterator](): IterableIterator<T>;
  at(index: number): T | undefined;
  concat(...items: (T | ConcatArray<T>)[]): T[];
  join(separator?: string): string;
  slice(start?: number, end?: number): T[];
  indexOf(searchElement: T, fromIndex?: number): number;
  lastIndexOf(searchElement: T, fromIndex?: number): number;
  includes(searchElement: T, fromIndex?: number): boolean;
  every<S extends T>(predicate: (value: T, index: number, array: readonly T[]) => value is S): this is readonly S[];
  every(predicate: (value: T, index: number, array: readonly T[]) => unknown): boolean;
  some(predicate: (value: T, index: number, array: readonly T[]) => unknown): boolean;
  forEach(callbackfn: (value: T, index: number, array: readonly T[]) => void): void;
  map<U>(callbackfn: (value: T, index: number, array: readonly T[]) => U): U[];
  filter<S extends T>(predicate: (value: T, index: number, array: readonly T[]) => value is S): S[];
  filter(predicate: (value: T, index: number, array: readonly T[]) => unknown): T[];
  find<S extends T>(predicate: (value: T, index: number, obj: readonly T[]) => value is S): S | undefined;
  find(predicate: (value: T, index: number, obj: readonly T[]) => unknown): T | undefined;
  findIndex(predicate: (value: T, index: number, obj: readonly T[]) => unknown): number;
  reduce(callbackfn: (previousValue: T, currentValue: T, currentIndex: number, array: readonly T[]) => T): T;
  reduce<U>(callbackfn: (previousValue: U, currentValue: T, currentIndex: number, array: readonly T[]) => U, initialValue: U): U;
  flat<D extends number = 1>(depth?: D): any[];
  flatMap<U>(callback: (value: T, index: number, array: readonly T[]) => U | readonly U[]): U[];
  entries(): IterableIterator<[number, T]>;
  keys(): IterableIterator<number>;
  values(): IterableIterator<T>;
}
interface ConcatArray<T> { readonly length: number; readonly [n: number]: T; join(separator?: string): string; slice(start?: number, end?: number): T[]; }
interface Array<T> extends ReadonlyArray<T> {
  length: number;
  [n: number]: T;
  push(...items: T[]): number;
  pop(): T | undefined;
  shift(): T | undefined;
  unshift(...items: T[]): number;
  reverse(): T[];
  sort(compareFn?: (a: T, b: T) => number): this;
  splice(start: number, deleteCount?: number, ...items: T[]): T[];
  fill(value: T, start?: number, end?: number): this;
  toSorted?(compareFn?: (a: T, b: T) => number): T[];
  toReversed?(): T[];
}
interface ArrayConstructor {
  new <T>(arrayLength?: number): T[];
  new <T>(...items: T[]): T[];
  isArray(arg: any): arg is any[];
  from<T>(iterable: Iterable<T> | ArrayLike<T>): T[];
  from<T, U>(iterable: Iterable<T> | ArrayLike<T>, mapfn: (v: T, k: number) => U): U[];
  of<T>(...items: T[]): T[];
}
declare var Array: ArrayConstructor;

interface TemplateStringsArray extends ReadonlyArray<string> { readonly raw: readonly string[]; }

interface Set<T> {
  readonly size: number;
  add(value: T): this;
  clear(): void;
  delete(value: T): boolean;
  forEach(callbackfn: (value: T, value2: T, set: Set<T>) => void): void;
  has(value: T): boolean;
  values(): IterableIterator<T>;
  [Symbol.iterator](): IterableIterator<T>;
}
interface SetConstructor { new <T = any>(values?: readonly T[] | Iterable<T> | null): Set<T>; }
declare var Set: SetConstructor;

interface Map<K, V> {
  readonly size: number;
  clear(): void;
  delete(key: K): boolean;
  forEach(callbackfn: (value: V, key: K, map: Map<K, V>) => void): void;
  get(key: K): V | undefined;
  has(key: K): boolean;
  set(key: K, value: V): this;
  entries(): IterableIterator<[K, V]>;
  keys(): IterableIterator<K>;
  values(): IterableIterator<V>;
  [Symbol.iterator](): IterableIterator<[K, V]>;
}
interface MapConstructor { new <K = any, V = any>(entries?: readonly (readonly [K, V])[] | Iterable<readonly [K, V]> | null): Map<K, V>; }
declare var Map: MapConstructor;

interface PromiseLike<T> { then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null): PromiseLike<TResult1 | TResult2>; }
interface Promise<T> extends PromiseLike<T> {
  then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null): Promise<TResult1 | TResult2>;
  catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | null): Promise<T | TResult>;
  finally(onfinally?: (() => void) | null): Promise<T>;
}
interface PromiseConstructor {
  new <T>(executor: (resolve: (value: T | PromiseLike<T>) => void, reject: (reason?: any) => void) => void): Promise<T>;
  resolve(): Promise<void>;
  resolve<T>(value: T | PromiseLike<T>): Promise<T>;
  reject<T = never>(reason?: any): Promise<T>;
  all<T>(values: Iterable<T | PromiseLike<T>>): Promise<Awaited<T>[]>;
  race<T>(values: Iterable<T | PromiseLike<T>>): Promise<Awaited<T>>;
  allSettled<T>(values: Iterable<T | PromiseLike<T>>): Promise<Array<{ status: 'fulfilled'; value: Awaited<T> } | { status: 'rejected'; reason: any }>>;
}
declare var Promise: PromiseConstructor;

type Awaited<T> = T extends null | undefined ? T : T extends object & { then(onfulfilled: infer F, ...args: infer _): any } ? (F extends (value: infer V, ...args: infer _) => any ? Awaited<V> : never) : T;
type Partial<T> = { [P in keyof T]?: T[P] };
type Required<T> = { [P in keyof T]-?: T[P] };
type Readonly<T> = { readonly [P in keyof T]: T[P] };
type Pick<T, K extends keyof T> = { [P in K]: T[P] };
type Record<K extends keyof any, T> = { [P in K]: T };
type Exclude<T, U> = T extends U ? never : T;
type Extract<T, U> = T extends U ? T : never;
type Omit<T, K extends keyof any> = Pick<T, Exclude<keyof T, K>>;
type NonNullable<T> = T & {};
type Parameters<T extends (...args: any) => any> = T extends (...args: infer P) => any ? P : never;
type ReturnType<T extends (...args: any) => any> = T extends (...args: any) => infer R ? R : any;

interface Error { name: string; message: string; stack?: string; }
interface ErrorConstructor { new (message?: string): Error; (message?: string): Error; }
declare var Error: ErrorConstructor;
declare var TypeError: ErrorConstructor;
declare var RangeError: ErrorConstructor;

interface Date {
  getTime(): number;
  getFullYear(): number;
  getMonth(): number;
  getDate(): number;
  toISOString(): string;
  toString(): string;
}
interface DateConstructor { new (value?: number | string | Date): Date; now(): number; parse(s: string): number; }
declare var Date: DateConstructor;

interface Math {
  readonly PI: number;
  abs(x: number): number;
  ceil(x: number): number;
  floor(x: number): number;
  round(x: number): number;
  max(...values: number[]): number;
  min(...values: number[]): number;
  pow(x: number, y: number): number;
  sqrt(x: number): number;
  random(): number;
  trunc(x: number): number;
}
declare var Math: Math;

interface JSON {
  parse(text: string, reviver?: (key: string, value: any) => any): any;
  stringify(value: any, replacer?: any, space?: string | number): string;
}
declare var JSON: JSON;

interface Console {
  log(...data: any[]): void;
  info(...data: any[]): void;
  warn(...data: any[]): void;
  error(...data: any[]): void;
  table(tabularData: any, properties?: readonly string[]): void;
  group(label?: string): void;
  groupCollapsed(label?: string): void;
  groupEnd(): void;
  time(label?: string): void;
  timeEnd(label?: string): void;
  assert(condition?: boolean, ...data: any[]): void;
}
declare var console: Console;

declare function isNaN(number: number): boolean;
declare function isFinite(number: number): boolean;
declare function parseInt(string: string, radix?: number): number;
declare function parseFloat(string: string): number;
declare function encodeURIComponent(uriComponent: string | number | boolean): string;
declare function decodeURIComponent(encodedURIComponent: string): string;
declare function btoa(data: string): string;
declare function atob(data: string): string;
declare function setTimeout(handler: (...args: any[]) => void, timeout?: number, ...args: any[]): number;
declare function clearTimeout(id?: number): void;
declare function setInterval(handler: (...args: any[]) => void, timeout?: number, ...args: any[]): number;
declare function clearInterval(id?: number): void;
declare function requestAnimationFrame(callback: (time: number) => void): number;
declare function cancelAnimationFrame(handle: number): void;
declare function structuredClone<T>(value: T): T;

interface ArrayBuffer { readonly byteLength: number; slice(begin: number, end?: number): ArrayBuffer; }
interface Uint8Array extends Iterable<number> {
  readonly length: number;
  readonly byteLength: number;
  readonly buffer: ArrayBuffer;
  [index: number]: number;
  fill(value: number, start?: number, end?: number): this;
  slice(start?: number, end?: number): Uint8Array;
  set(array: ArrayLike<number>, offset?: number): void;
}
interface Uint8ArrayConstructor {
  new (length: number): Uint8Array;
  new (buffer: ArrayBuffer): Uint8Array;
  new (values: Iterable<number>): Uint8Array;
  from(values: ArrayLike<number> | Iterable<number>): Uint8Array;
}
declare var Uint8Array: Uint8ArrayConstructor;

interface TextEncoder { encode(input?: string): Uint8Array; }
declare var TextEncoder: { new (): TextEncoder };
interface TextDecoder { decode(input?: ArrayBuffer | Uint8Array): string; }
declare var TextDecoder: { new (label?: string): TextDecoder };

interface CryptoKey { readonly type: string; readonly extractable: boolean; readonly algorithm: Record<string, any>; readonly usages: string[]; }
interface SubtleCrypto {
  digest(algorithm: string | { name: string }, data: ArrayBuffer | Uint8Array): Promise<ArrayBuffer>;
  importKey(format: string, keyData: ArrayBuffer | Uint8Array | Record<string, any>, algorithm: string | Record<string, any>, extractable: boolean, keyUsages: string[]): Promise<CryptoKey>;
  deriveKey(algorithm: Record<string, any>, baseKey: CryptoKey, derivedKeyType: Record<string, any>, extractable: boolean, keyUsages: string[]): Promise<CryptoKey>;
  generateKey(algorithm: Record<string, any>, extractable: boolean, keyUsages: string[]): Promise<CryptoKey>;
  encrypt(algorithm: Record<string, any>, key: CryptoKey, data: ArrayBuffer | Uint8Array): Promise<ArrayBuffer>;
  decrypt(algorithm: Record<string, any>, key: CryptoKey, data: ArrayBuffer | Uint8Array): Promise<ArrayBuffer>;
  sign(algorithm: string | Record<string, any>, key: CryptoKey, data: ArrayBuffer | Uint8Array): Promise<ArrayBuffer>;
  verify(algorithm: string | Record<string, any>, key: CryptoKey, signature: ArrayBuffer | Uint8Array, data: ArrayBuffer | Uint8Array): Promise<boolean>;
}
interface Crypto {
  readonly subtle: SubtleCrypto;
  getRandomValues<T extends Uint8Array>(array: T): T;
  randomUUID(): string;
}
declare var crypto: Crypto;

interface Headers {
  get(name: string): string | null;
  has(name: string): boolean;
  set(name: string, value: string): void;
  append(name: string, value: string): void;
  forEach(cb: (value: string, key: string) => void): void;
}
declare var Headers: { new (init?: Record<string, string> | [string, string][]): Headers };

interface Response {
  readonly ok: boolean;
  readonly status: number;
  readonly statusText: string;
  readonly headers: Headers;
  json(): Promise<any>;
  text(): Promise<string>;
  clone(): Response;
}
declare var Response: { new (body?: string | null, init?: { status?: number; statusText?: string; headers?: Record<string, string> | Headers }): Response };

interface AbortSignal { readonly aborted: boolean; readonly reason?: any; addEventListener(type: string, listener: () => void): void; }
interface AbortController { readonly signal: AbortSignal; abort(reason?: any): void; }
declare var AbortController: { new (): AbortController };

interface FormData { append(name: string, value: string | Blob): void; get(name: string): string | null; entries(): IterableIterator<[string, string]>; }
declare var FormData: { new (form?: HTMLFormElement): FormData };
interface Blob { readonly size: number; readonly type: string; text(): Promise<string>; }
declare var Blob: { new (parts?: any[], options?: { type?: string }): Blob };

declare function fetch(input: string | URL, init?: Record<string, any>): Promise<Response>;

interface Performance { now(): number; mark(name: string): void; measure(name: string, startMark?: string, endMark?: string): void; }
declare var performance: Performance;

interface IntersectionObserverEntry { readonly target: HTMLElement; readonly isIntersecting: boolean; readonly intersectionRatio: number; }
interface IntersectionObserver { observe(target: HTMLElement): void; unobserve(target: HTMLElement): void; disconnect(): void; }
declare var IntersectionObserver: { new (cb: (entries: IntersectionObserverEntry[]) => void, options?: Record<string, any>): IntersectionObserver };

interface ResizeObserverEntry { readonly target: HTMLElement; readonly contentRect: { width: number; height: number }; }
interface ResizeObserver { observe(target: HTMLElement): void; unobserve(target: HTMLElement): void; disconnect(): void; }
declare var ResizeObserver: { new (cb: (entries: ResizeObserverEntry[]) => void): ResizeObserver };

interface GeolocationPosition { readonly coords: { readonly latitude: number; readonly longitude: number; readonly accuracy: number }; }
interface GeolocationPositionError { readonly code: number; readonly message: string; }
interface Navigator {
  readonly onLine: boolean;
  readonly userAgent: string;
  readonly clipboard?: { writeText(text: string): Promise<void>; readText(): Promise<string> };
  readonly geolocation?: { getCurrentPosition(success: (pos: GeolocationPosition) => void, error?: (err: GeolocationPositionError) => void, options?: Record<string, any>): void };
  readonly serviceWorker?: { register(scriptURL: string): Promise<any>; ready: Promise<any> };
}
declare var navigator: Navigator;
declare var indexedDB: { open(name: string, version?: number): any };
declare var caches: { open(cacheName: string): Promise<any>; keys(): Promise<string[]>; delete(cacheName: string): Promise<boolean> };

interface DataTransfer {
  dropEffect: string;
  effectAllowed: string;
  setData(format: string, data: string): void;
  getData(format: string): string;
}
interface Event { readonly target: any; readonly currentTarget: any; readonly defaultPrevented: boolean; preventDefault(): void; stopPropagation(): void; }
interface MouseEvent extends Event { readonly clientX: number; readonly clientY: number; }
interface KeyboardEvent extends Event { readonly key: string; readonly code: string; }
interface DragEvent extends Event { readonly dataTransfer: DataTransfer | null; }
interface CanvasRenderingContext2D {
  fillStyle: string;
  strokeStyle: string;
  lineWidth: number;
  clearRect(x: number, y: number, w: number, h: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  arc(x: number, y: number, r: number, startAngle: number, endAngle: number, counterclockwise?: boolean): void;
  fill(): void;
  stroke(): void;
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  scale(x: number, y: number): void;
  rotate(angle: number): void;
}
interface HTMLElement {
  id: string;
  className: string;
  draggable: boolean;
  textContent: string | null;
  innerHTML: string;
  readonly children: ArrayLike<HTMLElement>;
  style: Record<string, string>;
  dataset: Record<string, string | undefined>;
  classList: { add(...c: string[]): void; remove(...c: string[]): void; toggle(c: string, force?: boolean): boolean; contains(c: string): boolean };
  addEventListener(type: string, listener: (ev: any) => void): void;
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  querySelector<E extends HTMLElement = HTMLElement>(selectors: string): E | null;
  querySelectorAll<E extends HTMLElement = HTMLElement>(selectors: string): E[];
  appendChild<T>(node: T): T;
  contains(other: HTMLElement | null): boolean;
  remove(): void;
}
interface HTMLCanvasElement extends HTMLElement { width: number; height: number; getContext(contextId: '2d'): CanvasRenderingContext2D | null; }
interface HTMLInputElement extends HTMLElement { value: string; checked: boolean; disabled: boolean; }
interface HTMLFormElement extends HTMLElement { reset(): void; }
interface Document {
  body: HTMLElement;
  cookie: string;
  getElementById(id: string): HTMLElement | null;
  querySelector<E extends HTMLElement = HTMLElement>(selectors: string): E | null;
  querySelectorAll<E extends HTMLElement = HTMLElement>(selectors: string): E[];
  createElement(tagName: string): HTMLElement;
}
interface Storage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}
declare var document: Document;
declare var window: any;
declare var localStorage: Storage;
declare var sessionStorage: Storage;
declare var URL: { new (url: string, base?: string): { href: string; origin: string; protocol: string; host: string; hostname: string; pathname: string; search: string; searchParams: { get(k: string): string | null; set(k: string, v: string): void; toString(): string }; toString(): string } };
declare var URLSearchParams: { new (init?: string | Record<string, string>): { get(k: string): string | null; set(k: string, v: string): void; entries(): IterableIterator<[string, string]>; toString(): string } };
declare function require(mod: string): any;
declare var inp: any;
declare var input: any;
interface Buffer { toString(encoding?: string): string; readonly length: number; }
declare var Buffer: { from(input: string, encoding?: string): Buffer; isBuffer(obj: any): obj is Buffer };
declare var process: { stdin: any; stdout: any; argv: string[]; env: Record<string, string | undefined>; exit(code?: number): never };
declare module 'fs' {
  export function readFileSync(path: number | string, encoding?: string): any;
  const fsDefault: { readFileSync(path: number | string, encoding?: string): any };
  export default fsDefault;
}
declare module 'readline' {
  export interface Interface { on(event: string, listener: (...args: any[]) => void): this; close(): void; }
  export function createInterface(options: any): Interface;
  const rlDefault: { createInterface(options: any): Interface };
  export default rlDefault;
}
`;

function collectDiagnostics(code: string): TsDiagnostic[] {
  const fileName = 'solution.ts';

  const compilerOptions: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    strict: false,
    strictNullChecks: true,
    noEmitOnError: false,
    skipLibCheck: true,
    noLib: false,
    lib: [VIRTUAL_LIB_NAME],
  };

  const libSourceFile = ts.createSourceFile(VIRTUAL_LIB_NAME, VIRTUAL_LIB_SOURCE, ts.ScriptTarget.ES2022);
  const userSourceFile = ts.createSourceFile(fileName, code, ts.ScriptTarget.ES2022);

  const host: ts.CompilerHost = {
    getSourceFile: (name) => {
      if (name === fileName) return userSourceFile;

      if (name === VIRTUAL_LIB_NAME || name.endsWith(VIRTUAL_LIB_NAME)) return libSourceFile;

      return undefined;
    },
    getDefaultLibFileName: () => VIRTUAL_LIB_NAME,
    writeFile: () => {},
    getCurrentDirectory: () => '/',
    getCanonicalFileName: (f) => f,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
    fileExists: (name) => name === fileName || name === VIRTUAL_LIB_NAME || name.endsWith(VIRTUAL_LIB_NAME),
    readFile: (name) => (name === fileName ? code : name === VIRTUAL_LIB_NAME ? VIRTUAL_LIB_SOURCE : undefined),
    directoryExists: () => true,
    getDirectories: () => [],
  };

  const program = ts.createProgram([fileName], compilerOptions, host);
  const syntactic = program.getSyntacticDiagnostics(userSourceFile);
  const semantic = program.getSemanticDiagnostics(userSourceFile);

  const results: TsDiagnostic[] = [];

  for (const d of [...syntactic, ...semantic]) {
    const msg = ts.flattenDiagnosticMessageText(d.messageText, '\n');
    const from = Math.max(0, d.start ?? 0);
    const to = Math.min(code.length, Math.max(from + 1, from + (d.length ?? 1)));
    results.push({ from, to, message: msg });
  }

  return results;
}

/**
 * Transpiles TypeScript code into plain ES2022 JavaScript without type checking.
 */
export function transpileTypeScript(code: string): string {
  if (!code || !code.trim()) return code || '';

  const transpileResult = ts.transpileModule(code, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
    },
  });

  return transpileResult.outputText;
}

/**
 * Returns character-range TypeScript syntax and type diagnostics for live editor linting.
 */
export function getTypeScriptDiagnostics(code: string): TsDiagnostic[] {
  if (!code || !code.trim()) return [];

  return collectDiagnostics(code);
}

/**
 * Type-checks TypeScript source code using the TypeScript compiler API
 * (`tsc --noEmit` equivalent) and emits JavaScript for runtime execution.
 */
export function checkAndCompileTypeScript(code: string): TsCheckResult {
  const diagnostics = collectDiagnostics(code).map((d) => d.message);

  return {
    passed: diagnostics.length === 0,
    diagnostics,
    compiledJs: transpileTypeScript(code),
  };
}
