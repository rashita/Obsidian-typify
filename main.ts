import { Plugin, WorkspaceLeaf, TFile } from 'obsidian';
// 型警告を避けるため、getActiveViewOfTypeを安全に使うためにany型を使用します。

// ターゲットとするプロパティ名とクラス名のベースを定数として定義
const TARGET_PROPERTY = 'type';
const CLASS_BASE_NAME = 'typify'; // 付与するクラスのベース名 (例: typify-hoge)

export default class TypifyPlugin extends Plugin {

    // プラグイン読み込み時に実行
    async onload() {
        console.log('Typify Plugin loaded. Dynamic class application enabled.');

        // ワークスペースのアクティブなリーフ（ノート）が切り替わるイベントを監視
        this.registerEvent(
            this.app.workspace.on('active-leaf-change', this.applyClassToActiveNote)
        );

        // ファイルのメタデータが変更されたイベントを監視 (リアルタイム更新のため)
        this.registerEvent(
            this.app.metadataCache.on('changed', this.applyClassToChangedNote)
        );

        // プラグイン起動時、現在開いている全てのノートにクラスを適用する
        this.app.workspace.getLeavesOfType('markdown').forEach(leaf => {
            this.applyClassToNote(leaf);
        });
    }

    // プラグインが無効化されるときに実行
    onunload() {
        console.log('Typify Plugin unloaded');
        
        // 全てのビューから動的クラスを確実に削除してクリーンアップ
        this.app.workspace.getLeavesOfType('markdown').forEach(leaf => {
            this.removeAllDynamicClasses(leaf);
        });
    }

    /**
     * ファイルの変更時に実行されるハンドラ
     * 変更されたファイルが現在開いているMarkdownビューに適用される
     */
    applyClassToChangedNote = (changedFile: TFile) => {
        // 🌟 修正ポイント: 問題のgetActiveView()を使用せず、getLeavesOfType('markdown')で全て反復処理
        
        // 変更されたファイルと同じファイルを開いているMarkdownビューを全て探す
        this.app.workspace.getLeavesOfType('markdown').forEach((leaf: WorkspaceLeaf) => {
            
            // leaf.view.file にアクセスするために any にキャスト（TFileの型定義を回避）
            const leafFile = (leaf.view as any).file as TFile | undefined;

            // リーフにファイルが割り当てられており、それが今変更されたファイルと同じ場合
            if (leafFile && leafFile === changedFile) {
                // クラスの付与/削除ロジックを再実行
                this.applyClassToNote(leaf);
            }
        });
    }

    /**
     * アクティブなリーフが変更されたときに実行されるハンドラ
     */
    applyClassToActiveNote = (leaf: WorkspaceLeaf | null) => {
        if (leaf && leaf.view?.getViewType() === 'markdown') {
            this.applyClassToNote(leaf);
        }
    };

    /**
     * 指定されたリーフのプロパティをチェックし、動的にクラスを付与/削除を決定
     */
    applyClassToNote = (leaf: WorkspaceLeaf) => {
        // TFileの型定義警告を回避するため、Viewからファイルを取得する際のany型キャストを維持
        const file = (leaf.view as any).file as TFile | undefined;
        const container = leaf.view.containerEl;

        // 初期化: 既存の動的クラスをすべて削除
        this.removeAllDynamicClasses(leaf);

        // ファイルが存在しない、またはビューがMarkdownでない場合は終了
        if (!file || leaf.view.getViewType() !== 'markdown') {
            return;
        }

        const cache = this.app.metadataCache.getFileCache(file);
        const properties = cache?.frontmatter;
        
        // 1. type プロパティの値を取得
        const propertyValue = properties?.[TARGET_PROPERTY];

        if (typeof propertyValue === 'string' && propertyValue.length > 0) {
            // 2. 値をクリーンアップしてクラス名に変換
            const safeValue = propertyValue.toLowerCase().replace(/[^a-z0-9]/g, '-');
            const dynamicClass = `${CLASS_BASE_NAME}-${safeValue}`;

            // 3. 新しいクラスを付与
            if (!container.hasClass(dynamicClass)) {
                container.addClass(dynamicClass);
                console.log(`Class ${dynamicClass} applied to: ${file.path}`);
            }
        }
    };

    /**
     * このプラグインが付与した全ての動的クラスを削除する
     */
    removeAllDynamicClasses = (leaf: WorkspaceLeaf) => {
        const container = leaf.view?.containerEl;
        if (!container) return;

        // containerEl の全てのクラスをチェック
        const classes = container.className.split(/\s+/);
        
        let removed = false;
        
        // CLASS_BASE_NAME ("typify-") で始まるクラスを探して削除
        const classesToRemove = classes.filter(cls => cls.startsWith(`${CLASS_BASE_NAME}-`));
        
        classesToRemove.forEach(cls => {
            container.removeClass(cls);
            removed = true;
        });

        if (removed) {
            console.log(`Dynamic classes removed.`);
        }
    };
}