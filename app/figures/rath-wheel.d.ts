type Handle = { set(value: number): void; destroy(): void };
export function mount(target: { stage: HTMLElement; svg: SVGSVGElement; read: { textContent: string | null } }, value: number): Handle;
