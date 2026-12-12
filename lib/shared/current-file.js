/**
 * 工作台开着、且当前有一个文本文件处于显示状态时，返回相对路径；否则 `undefined`。
 * Markdown 预览算显示中；其它已打开标签不参与。
 */
export function displayedRelative(input) {
    if (input.mode !== 'creator')
        return undefined;
    if (input.placeholder !== undefined)
        return undefined;
    if (input.media)
        return undefined;
    if (input.relative === undefined || input.relative === '')
        return undefined;
    return input.relative;
}
/** 写入模型系统提示；空路径返回空串，组装时这段会被丢掉。 */
export function currentFilePrompt(relative, locale) {
    if (relative === undefined || relative === '')
        return '';
    if (locale.toLowerCase().startsWith('zh')) {
        return [
            `用户正在工作台中打开工作目录内的文件：\`${relative}\`。`,
            '若需要阅读或修改该文件，请使用工作区文件工具访问此路径。不要说打不开本地编辑器。',
        ].join('\n');
    }
    return [
        `The user has this workspace file open in the workbench: \`${relative}\`.`,
        'If you need to read or edit it, use your workspace file tools on this path. Do not say you cannot open the local editor.',
    ].join('\n');
}
