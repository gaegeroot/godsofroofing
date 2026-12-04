const CHANNEL_ID = "UCXJp0sjyJRqXjraL_AhB8mg";
const SHORTS_COUNT = 4;

const decodeXml = (value) => value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (entity, code) => {
        if (code[0] !== "#") {
            const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
            return entities[code.toLowerCase()] ?? entity;
        }

        const codePoint = code[1].toLowerCase() === "x"
            ? Number.parseInt(code.slice(2), 16)
            : Number.parseInt(code.slice(1), 10);
        return codePoint <= 0x10ffff && !(codePoint >= 0xd800 && codePoint <= 0xdfff)
            ? String.fromCodePoint(codePoint)
            : entity;
    });

const getTagText = (entry, tagName) => {
    const match = entry.match(new RegExp(`<${tagName}>([\\s\\S]*?)</${tagName}>`));
    return match ? decodeXml(match[1]).trim() : "";
};

const getAttribute = (tag, name) => {
    const match = tag.match(new RegExp(`\\b${name}=["']([^"']*)["']`));
    return match ? decodeXml(match[1]) : "";
};

const parseShort = (entry) => {
    const id = getTagText(entry, "yt:videoId");
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return null;

    const alternateLink = entry.match(/<link\b[^>]*>/g)
        ?.find((tag) => getAttribute(tag, "rel") === "alternate");
    if (!alternateLink) return null;

    let url;
    try {
        url = new URL(getAttribute(alternateLink, "href"));
    } catch {
        return null;
    }

    const shortPath = url.pathname.match(/^\/shorts\/([A-Za-z0-9_-]{11})\/?$/);
    if (!["youtube.com", "www.youtube.com"].includes(url.hostname) || shortPath?.[1] !== id) {
        return null;
    }

    const title = getTagText(entry, "title");
    const publishedAt = getTagText(entry, "published");
    if (!title || !publishedAt || Number.isNaN(Date.parse(publishedAt))) return null;

    return { id, title, publishedAt };
};

const getLatestShorts = async () => {
    const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
    let response;

    try {
        response = await fetch(feedUrl, {
            headers: { Accept: "application/atom+xml" },
        });
    } catch (error) {
        console.error("YouTube Shorts feed request failed.", error);
        return Response.json({ error: "Unable to reach the YouTube feed." }, { status: 502 });
    }

    if (!response.ok) {
        console.error(`YouTube Shorts feed returned ${response.status}.`);
        return Response.json({ error: "The YouTube feed returned an error." }, { status: 502 });
    }

    const xml = await response.text();
    const shorts = [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/g)]
        .map(([, entry]) => parseShort(entry))
        .filter(Boolean)
        .slice(0, SHORTS_COUNT);

    return Response.json({ shorts }, {
        headers: {
            "Cache-Control": "public, max-age=900, s-maxage=900, stale-while-revalidate=3600",
            "X-Content-Type-Options": "nosniff",
        },
    });
};

export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        if (url.pathname === "/api/latest-shorts") {
            if (request.method !== "GET") {
                return new Response("Method Not Allowed", {
                    status: 405,
                    headers: { Allow: "GET" },
                });
            }
            return getLatestShorts();
        }

        return env.ASSETS.fetch(request);
    },
};
