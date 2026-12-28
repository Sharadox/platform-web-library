/** next/navigation's stand-in in the harness: the path comes from `?path=`, and moving does nothing. */
const query = new URLSearchParams(location.search);

export const usePathname = () => query.get("path") ?? "/en";
export const useSearchParams = () => new URLSearchParams(query.get("search") ?? "");
export const useRouter = () => ({ push() {}, replace() {}, refresh() {}, back() {}, prefetch() {} });
export const redirect = () => {
  throw new Error("redirect isn't drawn in the harness");
};
