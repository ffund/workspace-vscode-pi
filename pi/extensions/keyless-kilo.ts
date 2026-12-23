/** Kilo's free model takes requests without a key, and refuses the placeholder key that pi needs in models.json. So send none. */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
	pi.on("before_provider_headers", (event, ctx) => {
		if (ctx.model?.provider === "kilo-anon") event.headers["Authorization"] = null;
	});
}
