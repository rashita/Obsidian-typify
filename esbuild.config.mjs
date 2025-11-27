import esbuild from "esbuild";
import process from "process";
import builtins from "builtin-modules";

// --- 1. 定義セクション ---

const outdir = '/Users/Tadanori/Library/CloudStorage/Dropbox/textbox_node/local/data/.obsidian/plugins/typify'; 
const prod = (process.argv[2] === "production"); 

const banner = {
    js: `module.exports = require('obsidian');`
};

// --- 2. 共通設定とビルドの実行 ---

// esbuildの共通設定 (watchオプションを削除)
const config = {
    entryPoints: ["main.ts"], 
    outfile: `${outdir}/main.js`, 
    bundle: true,
    format: "cjs",
    target: "es2018",
    logLevel: "info",
    treeShaking: true,
    banner: banner, 
    sourcemap: prod ? false : "inline", 
    minify: prod,

    external: [
        "obsidian",
        "electron",
        // ... (builtins まで省略) ...
        ...builtins
    ]
};

// --- 3. モードごとの実行 ---

if (prod) {
    // 本番モード: 一度だけビルドして終了
    await esbuild.build(config).catch(() => process.exit(1));
    console.log("Production build complete.");
    process.exit(0);

} else {
    // 開発モード: context を使って監視を開始

    // context 生成時に onRebuild を渡す新しい方法を使用
    const ctx = await esbuild.context({
        ...config, // 共通設定を展開
        logLevel: "info", // 再度 log level を設定（オプション）

        // 🌟 修正ポイント: watch 関連のコールバックは context() のオプション内に記述
        plugins: [{
            name: 'watch-rebuild-logger',
            setup(build) {
                build.onEnd(result => {
                    if (result.errors.length > 0) {
                        console.error('watch build failed:', result.errors);
                    } else {
                        console.log('watch build succeeded.');
                    }
                });
            }
        }]
    });

    // 🌟 修正ポイント: context.watch() にはオプションを渡さない
    await ctx.watch(); 

    console.log("Watching for changes in development mode...");
}