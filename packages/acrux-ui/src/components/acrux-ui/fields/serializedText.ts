export interface SerializedTextCodec<T> {
  format: (value: T) => string;
  parse: (text: string) => T;
}
