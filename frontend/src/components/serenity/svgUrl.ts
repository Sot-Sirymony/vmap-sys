/** A drawing as the address of a picture; nothing is asked from the network. */
export const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
