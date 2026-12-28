/**
 * A promise as a client component gets it from the server (React Flight's chunk): a thenable whose `then` calls back
 * but answers nothing, unlike a `Promise`'s, which answers a new promise. A client component deriving a promise with
 * `.then` on it gets `undefined`, which `use` refuses ("An unsupported type was passed to use(): undefined").
 *
 * @example
 * <ClientNoteView party={flightThenable(party)} … />
 */
export function flightThenable<Value>(value: Value): Promise<Value> {
  const thenable = {
    status: "fulfilled",
    value,
    then(resolve: (value: Value) => void) {
      resolve(value);
    },
  };
  return thenable as unknown as Promise<Value>;
}
