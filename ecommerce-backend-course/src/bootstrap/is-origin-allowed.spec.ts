import * as fc from 'fast-check';
import { isOriginAllowed } from './is-origin-allowed';

/**
 * Property 5: Chấp nhận CORS khi và chỉ khi Origin nằm trong allowlist cấu hình.
 *
 * Với mọi chuỗi giá trị header `Origin` (khớp chính xác domain trong
 * allowlist, subdomain gần giống, sai scheme/port, giá trị rỗng, giá trị
 * không phải URL hợp lệ), request được cho phép khi và chỉ khi giá trị đó
 * xuất hiện nguyên văn trong danh sách allowlist đã cấu hình.
 *
 * Validates: Requirements 7.1
 */
describe('isOriginAllowed - Property 5 (exact-match allowlist decision)', () => {
    const allowlist = [
        'https://shop.example.com',
        'https://admin.example.com',
    ];

    // Exact matches: origins that are verbatim entries of the allowlist.
    const exactMatchArbitrary = fc.constantFrom(...allowlist);

    // Near-miss subdomains: look related to an allowlisted domain but are
    // not an exact string match (subdomain prefix, subdomain suffix, sibling
    // subdomain, or a completely different TLD appended after it).
    const nearMissSubdomainArbitrary = fc.constantFrom(
        'https://evil.shop.example.com',
        'https://shop.example.com.evil.com',
        'https://evil.admin.example.com',
        'https://admin.example.com.evil.com',
        'https://sub.shop.example.com',
        'https://shop.example.com.co',
        'https://notshop.example.com',
        'https://shopexample.com',
    );

    // Scheme variations: same host, different (or missing) protocol.
    const schemeVariationArbitrary = fc.constantFrom(
        'http://shop.example.com',
        'http://admin.example.com',
        'ftp://shop.example.com',
        'shop.example.com',
        'HTTPS://shop.example.com',
        'Https://Shop.Example.Com',
    );

    // Port variations: same scheme/host, explicit port appended.
    const portVariationArbitrary = fc.constantFrom(
        'https://shop.example.com:8443',
        'https://shop.example.com:443',
        'https://admin.example.com:8080',
    );

    // Empty string origin (distinct from `undefined` "no origin" case).
    const emptyStringArbitrary = fc.constant('');

    // Whitespace-only or whitespace-padded variants of allowlisted values -
    // these must NOT match, since the comparison is a verbatim string match.
    const whitespaceArbitrary = fc.constantFrom(
        ' ',
        '  ',
        '\t',
        '\n',
        ' https://shop.example.com',
        'https://shop.example.com ',
        '\thttps://admin.example.com\n',
    );

    // Arbitrary free-form strings, biased so that a fraction of generated
    // values deliberately collide with an allowlist entry (in addition to
    // whatever incidental collisions fc.string() alone might ever produce).
    const freeFormArbitrary = fc.oneof(
        { weight: 4, arbitrary: fc.string() },
        { weight: 1, arbitrary: fc.constantFrom(...allowlist) },
    );

    const originArbitrary = fc.oneof(
        exactMatchArbitrary,
        nearMissSubdomainArbitrary,
        schemeVariationArbitrary,
        portVariationArbitrary,
        emptyStringArbitrary,
        whitespaceArbitrary,
        freeFormArbitrary,
    );

    it('allows an origin if and only if it is verbatim in the allowlist', () => {
        fc.assert(
            fc.property(originArbitrary, (origin) => {
                const groundTruth = allowlist.includes(origin);
                expect(isOriginAllowed(origin, allowlist)).toBe(groundTruth);
            }),
            { numRuns: 100 },
        );
    });

    // The "no origin" exemption is a fixed, separate behavior: `undefined`
    // is not a string and therefore cannot be part of the generated
    // `allowlist.includes(origin)` ground-truth property above.
    it('always allows when there is no origin (undefined), regardless of allowlist', () => {
        expect(isOriginAllowed(undefined, allowlist)).toBe(true);
        expect(isOriginAllowed(undefined, [])).toBe(true);
    });
});
