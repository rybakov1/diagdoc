const editorialReferenceSlugs = new Set(["p0171", "p0300"]);

export function referenceDtcPath(id: string) {
  const slug = encodeURIComponent(id);
  return editorialReferenceSlugs.has(id) ? `/codes/${slug}/` : `/references/dtc/${slug}/`;
}
