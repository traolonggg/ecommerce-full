/**
 * Tách các origin trong env (CLIENT_URL có thể là danh sách cách nhau bởi dấu phẩy).
 */
export function parseEnvOrigins(...values: (string | undefined)[]): string[] {
    const out: string[] = [];
    for (const v of values) {
        if (!v) continue;
        for (const part of v.split(',')) {
            const s = part.trim();
            if (s) out.push(s);
        }
    }
    return [...new Set(out)];
}
