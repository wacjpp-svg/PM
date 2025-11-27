import React, { useState, useCallback } from 'react';
import { Card, Button, Input, LoadingSpinner, Icon } from './components/ui';
import { readFileContent, saveFile } from './services/fileService';
import { analyzeCharacters, replaceScriptRoles } from './services/scriptService';
import { CharacterStat, ReplacementRule, UploadedFile, FileType } from './types';

const App: React.FC = () => {
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState<CharacterStat[]>([]);
  const [rules, setRules] = useState<ReplacementRule[]>([]);
  
  // New State for Input Mode
  const [inputMode, setInputMode] = useState<'upload' | 'paste'>('upload');
  const [pastedContent, setPastedContent] = useState('');
  
  // Common logic to process content whether from file or paste
  const processScriptContent = (content: string, name: string, type: FileType, rawFile?: File) => {
      const extractedStats = analyzeCharacters(content);
      
      const initialRules: ReplacementRule[] = [];
      const timestamp = Date.now();
      
      if (extractedStats.length > 0) {
        initialRules.push({
          id: `auto-${timestamp}-1`,
          original: extractedStats[0].name,
          replacement: '女主'
        });
      }
      if (extractedStats.length > 1) {
        initialRules.push({
          id: `auto-${timestamp}-2`,
          original: extractedStats[1].name,
          replacement: '男主'
        });
      }

      setFile({
        name: name,
        type: type,
        content,
        rawFile: rawFile
      });
      setStats(extractedStats);
      setRules(initialRules);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    setIsLoading(true);
    // Reset states
    setFile(null);
    setStats([]);
    setRules([]);

    try {
      const content = await readFileContent(selectedFile);
      const fileType = selectedFile.name.endsWith('.docx') ? FileType.DOCX 
                     : selectedFile.name.endsWith('.pdf') ? FileType.PDF 
                     : FileType.TXT;

      processScriptContent(content, selectedFile.name, fileType, selectedFile);
      
    } catch (error) {
      alert(`读取文件失败: ${(error as Error).message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasteProcessing = () => {
      if (!pastedContent.trim()) {
          alert("请先粘贴剧本内容");
          return;
      }
      setIsLoading(true);
      setTimeout(() => {
          try {
              processScriptContent(pastedContent, "粘贴的剧本.txt", FileType.TXT);
          } catch (error) {
              alert("处理失败");
          } finally {
              setIsLoading(false);
          }
      }, 500);
  };

  const addRule = () => {
    const newRule: ReplacementRule = {
      id: Date.now().toString(),
      original: '',
      replacement: ''
    };
    setRules([...rules, newRule]);
  };

  const removeRule = (id: string) => {
    const newRules = rules.filter(r => r.id !== id);
    setRules(newRules);
  };

  const updateRule = (id: string, field: keyof ReplacementRule, value: string) => {
    const newRules = rules.map(r => r.id === id ? { ...r, [field]: value } : r);
    setRules(newRules);
  };

  const handleExport = async () => {
    if (!file) return;
    setIsLoading(true);
    setTimeout(async () => {
        try {
            const finalContent = replaceScriptRoles(file.content, rules);
            await saveFile(finalContent, file.name, file.type, file.rawFile, rules);
        } catch (e) {
            alert("导出失败: " + (e as Error).message);
        } finally {
            setIsLoading(false);
        }
    }, 100);
  };

  // Helper to add rule from stats
  const addStatAsRule = (statName: string) => {
      // Check if rule already exists
      if(rules.some(r => r.original === statName)) return;

      const emptyRuleIndex = rules.findIndex(r => r.original === '');
      if (emptyRuleIndex >= 0) {
          updateRule(rules[emptyRuleIndex].id, 'original', statName);
      } else {
          const newId = Date.now().toString();
          setRules([...rules, { id: newId, original: statName, replacement: '' }]);
      }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-background-light dark:bg-background-dark pb-28">
      
      {/* Top App Bar */}
      <div className="sticky top-0 z-10 w-full bg-background-light/80 dark:bg-background-dark/80 backdrop-blur-md border-b border-border-light dark:border-border-dark">
        <div className="flex flex-col gap-2 p-4 pt-5 pb-3">
            <h1 className="text-text-primary-light dark:text-text-primary-dark text-center text-lg font-bold leading-tight">
                角色名转换工具
            </h1>
        </div>
      </div>

      <main className="flex flex-col gap-4 p-4">
        
        {/* Segmented Buttons */}
        <div className="flex">
            <div className="flex h-10 flex-1 items-center justify-center rounded-lg bg-zinc-200 dark:bg-zinc-700 p-1">
                <label className={`flex h-full grow cursor-pointer items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-medium leading-normal transition-all ${inputMode === 'upload' ? 'bg-card-light shadow-sm dark:bg-card-dark text-text-primary-light dark:text-text-primary-dark' : 'text-text-secondary-light dark:text-text-secondary-dark'}`}>
                    <span className="truncate">文件上传</span>
                    <input className="invisible w-0" name="input-mode" type="radio" value="file" checked={inputMode === 'upload'} onChange={() => setInputMode('upload')} />
                </label>
                <label className={`flex h-full grow cursor-pointer items-center justify-center overflow-hidden rounded-lg px-2 text-sm font-medium leading-normal transition-all ${inputMode === 'paste' ? 'bg-card-light shadow-sm dark:bg-card-dark text-text-primary-light dark:text-text-primary-dark' : 'text-text-secondary-light dark:text-text-secondary-dark'}`}>
                    <span className="truncate">文本粘贴</span>
                    <input className="invisible w-0" name="input-mode" type="radio" value="text" checked={inputMode === 'paste'} onChange={() => setInputMode('paste')} />
                </label>
            </div>
        </div>

        {/* Content Card: File Upload / Text Paste */}
        <div className="flex flex-col gap-4 rounded-lg bg-card-light dark:bg-card-dark p-4 shadow-sm">
            {inputMode === 'upload' ? (
                 <label className="flex flex-col items-center gap-6 rounded-lg border-2 border-dashed border-border-light dark:border-border-dark px-6 py-14 text-center cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                    <div className="flex max-w-[480px] flex-col items-center gap-2">
                        {file ? (
                             <>
                                <Icon name="check_circle" className="text-green-500 text-4xl" />
                                <p className="text-text-primary-light dark:text-text-primary-dark text-base font-semibold leading-tight">{file.name}</p>
                                <p className="text-text-secondary-light dark:text-text-secondary-dark text-sm font-normal leading-normal">点击重新上传</p>
                             </>
                        ) : (
                             <>
                                <p className="text-text-primary-light dark:text-text-primary-dark text-base font-semibold leading-tight">点击或拖拽文件到此处</p>
                                <p className="text-text-secondary-light dark:text-text-secondary-dark text-sm font-normal leading-normal">支持 .txt, .doc, .docx, .pdf</p>
                             </>
                        )}
                    </div>
                    {!file && (
                        <div className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary/10 dark:bg-primary/20 text-primary text-sm font-bold leading-normal tracking-[0.015em]">
                            <span className="truncate">选择文件</span>
                        </div>
                    )}
                    <input type='file' className="hidden" accept=".txt,.docx,.pdf,.doc" onChange={handleFileUpload} />
                 </label>
            ) : (
                <div className="flex flex-col gap-4">
                     <textarea 
                        className="w-full h-48 p-3 bg-zinc-100 dark:bg-zinc-800 rounded-lg border-none text-base focus:ring-2 focus:ring-primary outline-none resize-none text-text-primary-light dark:text-text-primary-dark placeholder:text-text-secondary-light dark:placeholder:text-text-secondary-dark"
                        placeholder="请在此处直接粘贴剧本内容..."
                        value={pastedContent}
                        onChange={(e) => setPastedContent(e.target.value)}
                    />
                    <Button variant="ghost" onClick={handlePasteProcessing} className="bg-primary/10 text-primary hover:bg-primary/20">
                        <Icon name="play_arrow" className="mr-2" />
                        开始分析
                    </Button>
                </div>
            )}
        </div>

        {isLoading && <LoadingSpinner />}

        {/* Stats Chips (Only show if file loaded) */}
        {file && !isLoading && stats.length > 0 && (
            <div className="flex flex-wrap gap-2 px-1">
                {stats.slice(0, 8).map(stat => (
                    <button
                        key={stat.name}
                        onClick={() => addStatAsRule(stat.name)}
                        className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-zinc-200 dark:bg-zinc-700 text-text-primary-light dark:text-text-primary-dark hover:bg-primary hover:text-white transition-colors"
                    >
                        {stat.name}
                        <span className="ml-1 opacity-60">{stat.count}</span>
                        <Icon name="add" className="text-xs ml-1" />
                    </button>
                ))}
            </div>
        )}

        {/* Mapping List Card */}
        {file && !isLoading && (
            <Card className="shadow-sm" title="角色名映射">
                 <div className="flex flex-col gap-0">
                    {/* Datalists */}
                    <datalist id="character-list">
                        {stats.map(s => <option key={s.name} value={s.name}>{s.count} 次出现</option>)}
                    </datalist>
                    <datalist id="preset-roles">
                        <option value="女主">女主</option>
                        <option value="男主">男主</option>
                        <option value="女反">女反</option>
                        <option value="男反">男反</option>
                    </datalist>

                    {rules.length === 0 && (
                        <div className="p-8 text-center text-text-secondary-light dark:text-text-secondary-dark">
                            <p>暂无映射规则</p>
                            <p className="text-sm mt-1">点击上方人名或下方按钮添加</p>
                        </div>
                    )}

                    {rules.map((rule, index) => (
                        <div key={rule.id}>
                            <div className="flex items-center gap-3 px-4 py-2 min-h-14">
                                <Input 
                                    list="character-list"
                                    placeholder="原名" 
                                    value={rule.original}
                                    onChange={(e) => updateRule(rule.id, 'original', e.target.value)}
                                />
                                <Icon name="arrow_forward" className="text-text-secondary-light dark:text-text-secondary-dark text-xl" />
                                <Input 
                                    list="preset-roles"
                                    placeholder="新名" 
                                    value={rule.replacement}
                                    onChange={(e) => updateRule(rule.id, 'replacement', e.target.value)}
                                />
                                <Button variant="icon" onClick={() => removeRule(rule.id)}>
                                    <Icon name="remove_circle" className="text-xl" />
                                </Button>
                            </div>
                            {/* Divider if not last */}
                            {index < rules.length - 1 && <div className="h-px bg-border-light dark:bg-border-dark mx-4 my-1"></div>}
                        </div>
                    ))}

                    <div className="h-px bg-border-light dark:bg-border-dark mx-4 my-2"></div>
                    
                    <Button variant="ghost" onClick={addRule} className="justify-start gap-2 pl-4">
                        <Icon name="add_circle" className="text-xl" />
                        <span className="truncate">添加映射</span>
                    </Button>
                 </div>
            </Card>
        )}
      </main>

      {/* Floating Action Button */}
      <div className="fixed bottom-0 left-0 right-0 z-10 p-4 bg-gradient-to-t from-background-light via-background-light to-transparent dark:from-background-dark dark:via-background-dark pt-8">
        <Button onClick={handleExport} disabled={!file || isLoading}>
          <span className="truncate">{isLoading ? '处理中...' : '导出文件'}</span>
        </Button>
      </div>
      
    </div>
  );
};

export default App;