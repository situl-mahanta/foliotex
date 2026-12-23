import type { TemplateDefinition } from '../types/cv';

interface Props {
  template: TemplateDefinition;
}

export function TemplateThumbnail({ template }: Props) {
  const accent = template.defaultAccent;
  const { family, styleVariant } = template;

  const isModerncv = family === 'moderncv';
  const isModerncvSplit = isModerncv && styleVariant !== 'banking';
  const isTwenty = family === 'twentyseconds';
  const isLime = family === 'limecv';
  const isAwesome = family === 'awesome' || family === 'awesome-phd';
  const isSangmin = family === 'academic-sangmin';
  const isHanyixu = family === 'academic-hanyixu';
  const isYaac = family === 'yaac';
  const isAlta = family === 'altacv';
  const isSb2nov = family === 'sb2nov';
  const isLatexcv = family === 'latexcv';
  const isAuto = family === 'autocv';

  return (
    <div
      className="relative aspect-[8.5/11] w-full overflow-hidden rounded-md border border-slate-200 dark:border-slate-700 bg-white text-slate-900 p-4 select-none shadow-sm transition-transform duration-200 group-hover:-translate-y-0.5"
      aria-hidden="true"
    >
      {/* Masthead / Header per family & variant */}
      {isTwenty ? (
        <div className="grid grid-cols-[35%_1fr] gap-2.5 h-full">
          <div className="-m-4 mr-0 p-3 bg-sky-50 border-r border-sky-100 space-y-2.5">
            <div>
              <div className="text-[10px] font-bold leading-tight" style={{ color: accent }}>
                Maya Chen
              </div>
              <div className="text-[4.6px] font-semibold text-slate-500 mt-0.5">
                Systems Engineer
              </div>
              <div className="text-[4.2px] text-slate-500 mt-1 space-y-0.5">
                <div>Seattle, WA</div>
                <div>maya@example.com</div>
                <div>mayachen.dev</div>
              </div>
            </div>
            <MiniSidebar accent={accent} />
          </div>
          <MiniMain accent={accent} />
        </div>
      ) : (
        <>
          {isLime && (
            <div className="-mx-4 -mt-4 mb-2.5 px-4 py-3 text-white" style={{ backgroundColor: accent }}>
              <div className="text-[11px] font-bold leading-none">Maya Chen</div>
              <div className="text-[5.2px] text-white/90 mt-0.5">Senior Distributed Systems Engineer</div>
              <div className="text-[4.4px] text-white/80 mt-0.5">
                Seattle, WA · maya@example.com · mayachen.dev
              </div>
            </div>
          )}

          {family === 'jakes' && (
            <div className="text-center pb-2 mb-2 border-b border-slate-900/80">
              <div className="text-[11px] font-bold tracking-wide" style={{ color: accent, fontFamily: 'var(--font-cv-serif)' }}>
                Maya Chen
              </div>
              <div className="text-[5.2px] text-slate-500 mt-0.5">
                Seattle, WA · maya@example.com · github.com/mayachen
              </div>
            </div>
          )}

          {isSb2nov && (
            <div className="flex items-start justify-between pb-1.5 mb-2 border-b border-slate-300">
              <div>
                <div className="text-[11px] font-bold leading-none" style={{ color: accent }}>Maya Chen</div>
                <div className="text-[4.8px] italic text-slate-500 mt-0.5">Software Engineer</div>
              </div>
              <div className="text-right text-[4.4px] text-slate-500 leading-tight">
                <div>maya@example.com</div>
                <div>github.com/mayachen</div>
              </div>
            </div>
          )}

          {isLatexcv && styleVariant === 'classic' && (
            <div className="text-center pb-2 mb-2 border-b border-slate-300">
              <div className="text-[11px] font-bold" style={{ color: accent, fontFamily: 'var(--font-cv-serif)' }}>
                Maya Chen
              </div>
              <div className="text-[4.8px] italic text-slate-500 mt-0.5">Senior Systems Engineer</div>
              <div className="text-[4.5px] text-slate-500 mt-0.5">Seattle, WA · maya@example.com</div>
            </div>
          )}

          {isLatexcv && styleVariant !== 'classic' && (
            <div className="pb-1.5 mb-2 border-b-2" style={{ borderColor: accent }}>
              <div className="text-[11px] font-bold leading-none" style={{ color: accent }}>Maya Chen</div>
              <div className="text-[5px] text-slate-500 mt-0.5">
                Senior Systems Engineer · Seattle, WA · maya@example.com
              </div>
            </div>
          )}

          {family === 'deedy' && (
            <div className="text-center pb-2 mb-2 border-b border-slate-300">
              <div className="text-[11.5px] font-bold tracking-tight text-slate-900">Maya Chen</div>
              <div className="text-[5px] text-slate-500 mt-0.5">
                Distributed Systems · Seattle, WA · maya@example.com
              </div>
            </div>
          )}

          {isAlta && (
            <div className="pb-2 mb-2 border-b-2" style={{ borderColor: accent }}>
              <div className="text-[11px] font-bold leading-none text-slate-900">Maya Chen</div>
              <div className="text-[5.8px] font-semibold mt-0.5" style={{ color: accent }}>
                Senior Distributed Systems Engineer
              </div>
              <div className="text-[4.8px] text-slate-500 mt-0.5">
                maya@example.com · Seattle, WA · mayachen.dev
              </div>
            </div>
          )}

          {isAwesome && (
            <div className="text-center pb-2 mb-2">
              <div className="text-[11.5px] font-bold tracking-tight text-slate-900">Maya Chen</div>
              <div className="text-[4.8px] font-semibold tracking-wider mt-0.5" style={{ color: accent }}>
                DISTRIBUTED SYSTEMS ENGINEER
              </div>
              <div className="text-[4.5px] text-slate-500 mt-0.5">
                +1 415 555 0194 | maya@example.com | mayachen.dev
              </div>
            </div>
          )}

          {isYaac && (
            <div className="text-center pb-1.5 mb-2 border-b" style={{ borderColor: accent }}>
              <div className="text-[11px] font-bold text-slate-900">Maya Chen</div>
              <div className="text-[5.2px] font-semibold mt-0.5" style={{ color: accent }}>
                Distributed Systems Engineer
              </div>
              <div className="text-[4.4px] text-slate-500 mt-0.5">
                maya@example.com · mayachen.dev
              </div>
            </div>
          )}

          {isAuto && (
            <div className="text-center pb-1.5 mb-2 border-b" style={{ borderColor: accent }}>
              <div className="text-[11px] font-bold" style={{ color: accent, fontFamily: 'var(--font-cv-modern)' }}>
                Maya Chen
              </div>
              <div className="text-[4.8px] font-medium text-slate-700 mt-0.5">Systems Engineer</div>
              <div className="text-[4.4px] text-slate-500 mt-0.5">
                Seattle, WA | maya@example.com | github.com/mayachen
              </div>
            </div>
          )}

          {isModerncv && styleVariant === 'casual' && (
            <div className="text-center pb-2 mb-2">
              <div className="text-[11px] font-bold text-slate-900" style={{ fontFamily: 'var(--font-cv-modern)' }}>
                Maya Chen
              </div>
              <div className="text-[5px] italic mt-0.5" style={{ color: accent }}>Systems Engineer</div>
              <div className="h-[1.5px] mt-1 mb-1" style={{ backgroundColor: accent }} />
              <div className="text-[4.3px] text-slate-500">Seattle, WA · maya@example.com</div>
            </div>
          )}

          {isSangmin && (
            <div className="pb-1.5 mb-2 border-b-2" style={{ borderColor: accent }}>
              <div className="text-[11px] font-bold leading-none text-slate-900">Nadia Okafor</div>
              <div className="text-[5.2px] font-semibold mt-0.5" style={{ color: accent }}>
                PhD Candidate · Computational Biology
              </div>
              <div className="text-[4.4px] text-slate-500 mt-0.5">
                ORCID · Google Scholar · nadia@example.edu
              </div>
            </div>
          )}

          {isHanyixu && (
            <div className="text-center pb-1.5 mb-2 border-b" style={{ borderColor: accent }}>
              <div className="text-[10.5px] font-bold" style={{ color: accent, fontFamily: 'var(--font-cv-serif)' }}>
                Hannah Lindqvist
              </div>
              <div className="text-[4.7px] italic text-slate-600 mt-0.5">Associate Professor of Physics</div>
              <div className="text-[4.3px] text-slate-500 mt-0.5">
                hannah@example.edu · ORCID · Google Scholar
              </div>
            </div>
          )}

          {isModerncv && (styleVariant === 'classic' || styleVariant === 'academic') && (
            <div className="flex items-start justify-between pb-2 mb-2 border-b border-slate-200">
              <div>
                <div className="text-[11px] font-bold leading-none text-slate-900" style={{ fontFamily: 'var(--font-cv-modern)' }}>
                  {styleVariant === 'academic' ? 'Mateo Alvarez' : 'Maya Chen'}
                </div>
                <div className="text-[5.2px] italic text-slate-500 mt-0.5">Systems Engineer</div>
              </div>
              <div className="text-right text-[4.5px] text-slate-500 leading-tight">
                <div>Seattle, WA</div>
                <div>maya@example.com</div>
                <div>github.com/mayachen</div>
              </div>
            </div>
          )}

          {isModerncv && styleVariant === 'oldstyle' && (
            <div className="text-center pb-1.5 mb-2 border-b border-slate-300">
              <div className="text-[11px] font-semibold tracking-wider text-slate-900" style={{ fontFamily: 'var(--font-cv-serif)', fontVariant: 'small-caps' }}>
                Maya Chen
              </div>
              <div className="text-[5px] italic text-slate-500 mt-0.5">Systems Engineer · Academic</div>
              <div className="text-[4.3px] text-slate-500 mt-0.5">Seattle, WA · maya@example.com</div>
            </div>
          )}

          {isModerncv && styleVariant === 'banking' && (
            <div className="text-center pb-1.5 mb-2 border-b" style={{ borderColor: accent }}>
              <div className="text-[11px] font-bold" style={{ color: accent }}>Maya Chen</div>
              <div className="text-[4.8px] text-slate-600 mt-0.5">Senior Distributed Systems Engineer</div>
              <div className="text-[4.3px] text-slate-500 mt-0.5">Seattle, WA · maya@example.com · mayachen.dev</div>
            </div>
          )}

          {isModerncv && styleVariant === 'fancy' && (
            <div className="-mx-4 -mt-4 mb-2.5 px-4 py-2.5 bg-slate-100 border-b border-slate-200">
              <div className="text-[11px] font-bold leading-none" style={{ color: accent }}>Maya Chen</div>
              <div className="text-[5px] italic text-slate-600 mt-0.5">Systems Engineer</div>
              <div className="text-[4.3px] text-slate-500 mt-0.5">Seattle, WA · maya@example.com</div>
            </div>
          )}

          {/* Body layout */}
          {template.layout === 'two-column' ? (
            <div
              className="grid gap-2.5 h-[76%]"
              style={{
                gridTemplateColumns:
                  template.sideColumnPosition === 'left' ? '34% 1fr' : '1fr 34%',
              }}
            >
              {template.sideColumnPosition === 'left' ? (
                <>
                  <MiniSidebar accent={accent} />
                  <MiniMain accent={accent} />
                </>
              ) : (
                <>
                  <MiniMain accent={accent} />
                  <MiniSidebar accent={accent} />
                </>
              )}
            </div>
          ) : isModerncvSplit ? (
            <div className="space-y-2.5">
              {['Experience', 'Education', 'Projects', 'Skills'].map((sec) => (
                <div key={sec}>
                  {styleVariant === 'fancy' ? (
                    <div className="bg-slate-100 px-1.5 py-0.5 mb-1 text-[5.8px] font-bold" style={{ color: accent }}>
                      {sec}
                    </div>
                  ) : (
                    <div className="grid grid-cols-[20%_1fr] items-center gap-2 mb-1">
                      <div className="h-[2.5px] rounded-full" style={{ backgroundColor: accent }} />
                      <div className="text-[6px] font-bold" style={{ color: accent }}>{sec}</div>
                    </div>
                  )}
                  <div className="grid grid-cols-[20%_1fr] gap-2 mb-1">
                    <div className="text-[4.3px] text-right text-slate-400 tabular-nums">2022–Now</div>
                    <div className="space-y-0.5">
                      <div className="h-[3.5px] w-3/4 rounded-sm bg-slate-800/80" />
                      <div className="h-[2.5px] w-full rounded-sm bg-slate-300" />
                      <div className="h-[2.5px] w-5/6 rounded-sm bg-slate-300" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {(family === 'awesome-phd' || isSangmin || isHanyixu || styleVariant === 'academic'
                ? ['Education', 'Publications', 'Grants', 'Teaching']
                : ['Experience', 'Projects', 'Education', 'Skills']
              ).map((sec) => (
                <div key={sec}>
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="text-[5.8px] font-bold tracking-wide" style={{ color: accent }}>
                      {isAwesome || isYaac ? sec : sec.toUpperCase()}
                    </div>
                    <div
                      className="flex-1 h-[0.75px]"
                      style={{
                        backgroundColor: isAwesome ? '#cbd5e1' : accent,
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <div className="h-[3.5px] w-1/2 rounded-sm bg-slate-800/80" />
                      <div className="h-[2.5px] w-1/5 rounded-sm bg-slate-300" />
                    </div>
                    <div className="h-[2.5px] w-full rounded-sm bg-slate-200" />
                    <div className="h-[2.5px] w-11/12 rounded-sm bg-slate-200" />
                    {sec === 'Experience' && (
                      <>
                        <div className="flex justify-between items-center pt-1">
                          <div className="h-[3.5px] w-2/5 rounded-sm bg-slate-800/70" />
                          <div className="h-[2.5px] w-1/5 rounded-sm bg-slate-300" />
                        </div>
                        <div className="h-[2.5px] w-10/12 rounded-sm bg-slate-200" />
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function MiniSidebar({ accent }: { accent: string }) {
  return (
    <div className="space-y-2.5">
      {['Education', 'Skills', 'Awards'].map((sec) => (
        <div key={sec}>
          <div className="text-[5.2px] font-bold pb-0.5 mb-1 border-b" style={{ color: accent, borderColor: accent }}>
            {sec.toUpperCase()}
          </div>
          <div className="space-y-1">
            <div className="h-[3px] w-4/5 rounded-sm bg-slate-800/75" />
            <div className="h-[2.5px] w-full rounded-sm bg-slate-200" />
            <div className="h-[2.5px] w-3/4 rounded-sm bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

function MiniMain({ accent }: { accent: string }) {
  return (
    <div className="space-y-2.5">
      {['Experience', 'Projects', 'Publications'].map((sec) => (
        <div key={sec}>
          <div className="text-[5.2px] font-bold pb-0.5 mb-1 border-b" style={{ color: accent, borderColor: accent }}>
            {sec.toUpperCase()}
          </div>
          <div className="space-y-1">
            <div className="flex justify-between">
              <div className="h-[3px] w-1/2 rounded-sm bg-slate-800/80" />
              <div className="h-[2.5px] w-1/5 rounded-sm bg-slate-300" />
            </div>
            <div className="h-[2.5px] w-full rounded-sm bg-slate-200" />
            <div className="h-[2.5px] w-11/12 rounded-sm bg-slate-200" />
            {sec === 'Experience' && (
              <>
                <div className="h-[3px] w-2/5 rounded-sm bg-slate-800/70 mt-1" />
                <div className="h-[2.5px] w-10/12 rounded-sm bg-slate-200" />
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
