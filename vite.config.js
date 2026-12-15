import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig(({ mode }) => {
    const isSingleFile = mode === "single";

    return {
        base: "./",
        plugins: isSingleFile ? [viteSingleFile()] : [],
        build: {
            outDir: "dist",
            assetsDir: "assets",
            sourcemap: false
        },
        server: {
            port: 5173,
            open: true
        }
    };
});