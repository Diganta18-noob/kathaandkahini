/** Sign-in only ever returns to a studio page, never to an address someone put in the link. */
export function studioPath(path: unknown) {
  return typeof path === 'string'
    && /^\/admin(\/publishing|\/youtube(\/[\w-]{11})?|\/analytics(\/(live|audience|compare|advice|videos|(youtube|instagram|facebook)(\/[\w-]{1,40})?))?)?$/.test(path) ? path : '/admin';
}
