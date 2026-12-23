import type { TemplateId } from '../types/cv';

export const FOLIO_DEEDY_CLS = `% folio-deedy.cls — Standalone two-column resume class
% Derived from deedy/Deedy-Resume (Copyright Debarghya Das)
% Licensed under the Apache License, Version 2.0 (https://www.apache.org/licenses/LICENSE-2.0)
% Modifications: Portable TeX Live/Tectonic fonts and unified color/section macros.
\\NeedsTeXFormat{LaTeX2e}
\\ProvidesClass{folio-deedy}[2026/12/01 FolioTeX portable Deedy-inspired class]
\\LoadClass[10pt]{article}

\\RequirePackage[T1]{fontenc}
\\RequirePackage[utf8]{inputenc}
\\RequirePackage{geometry}
\\RequirePackage{xcolor}
\\RequirePackage{hyperref}
\\RequirePackage{enumitem}
\\RequirePackage{parskip}
\\RequirePackage{paracol}
\\RequirePackage{helvet}
\\RequirePackage{lmodern}
\\RequirePackage{microtype}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\definecolor{deedyaccent}{HTML}{1D4ED8}
\\definecolor{deedymuted}{HTML}{4B5563}
\\definecolor{deedyrule}{HTML}{CBD5E1}

\\newcommand{\\deedyname}[2]{%
  \\begin{center}%
    {\\Huge\\bfseries #1}\\\\[3pt]%
    {\\small\\color{deedymuted} #2}%
  \\end{center}%
  \\vspace{4pt}%
  {\\color{deedyrule}\\hrule height 0.6pt}%
  \\vspace{8pt}%
}

\\newcommand{\\deedysection}[1]{%
  \\vspace{8pt}%
  {\\large\\bfseries\\color{deedyaccent}\\MakeUppercase{#1}}\\\\[-4pt]%
  {\\color{deedyaccent}\\rule{\\linewidth}{0.7pt}}%
  \\vspace{4pt}%
}

\\newcommand{\\deedyentry}[4]{%
  \\textbf{#1}\\hfill{\\small\\color{deedymuted}#2}\\\\%
  {\\small\\textit{#3}\\ifx\\relax#4\\relax\\else\\hfill\\color{deedymuted}#4\\fi}%
  \\vspace{2pt}%
}

\\newenvironment{deedylist}{%
  \\begin{itemize}[leftmargin=12pt, itemsep=1.5pt, topsep=2pt, parsep=0pt]\\small
}{%
  \\end{itemize}\\vspace{3pt}
}
`;

export const FOLIO_ALTACV_CLS = `% folio-altacv.cls — Standalone two-column CV class
% Design inspired by liantze/AltaCV (Copyright LianTze Lim)
% Original license: LaTeX Project Public License (LPPL) v1.3c or later.
% Per LPPL v1.3c Section 6, this adapted standalone file is renamed folio-altacv.cls
% and is not the official altacv.cls maintained by LianTze Lim.
\\NeedsTeXFormat{LaTeX2e}
\\ProvidesClass{folio-altacv}[2026/12/01 FolioTeX portable AltaCV-inspired class]
\\LoadClass[10pt]{article}

\\RequirePackage[T1]{fontenc}
\\RequirePackage[utf8]{inputenc}
\\RequirePackage{geometry}
\\RequirePackage{xcolor}
\\RequirePackage{hyperref}
\\RequirePackage{enumitem}
\\RequirePackage{paracol}
\\RequirePackage{helvet}
\\RequirePackage{lmodern}
\\RequirePackage{microtype}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\definecolor{altaaccent}{HTML}{7C2D12}
\\definecolor{altadark}{HTML}{1F2937}
\\definecolor{altamuted}{HTML}{4B5563}

\\newcommand{\\altaheader}[3]{%
  {\\Huge\\bfseries\\color{altadark} #1}\\\\[3pt]%
  {\\large\\color{altaaccent}\\bfseries #2}\\\\[4pt]%
  {\\small\\color{altamuted} #3}%
  \\vspace{8pt}%
  {\\color{altaaccent}\\hrule height 1.2pt}%
  \\vspace{8pt}%
}

\\newcommand{\\altasection}[1]{%
  \\vspace{8pt}%
  {\\large\\bfseries\\color{altadark}\\MakeUppercase{#1}}\\\\[-4pt]%
  {\\color{altaaccent}\\rule{\\linewidth}{1.1pt}}%
  \\vspace{4pt}%
}

\\newcommand{\\altaentry}[4]{%
  {\\bfseries\\color{altadark}#1}\\hfill{\\small\\color{altaaccent}#2}\\\\%
  {\\small\\textbf{\\color{altamuted}#3}\\ifx\\relax#4\\relax\\else\\hfill\\color{altamuted}#4\\fi}%
  \\vspace{2pt}%
}

\\newenvironment{altalist}{%
  \\begin{itemize}[leftmargin=12pt, itemsep=1.5pt, topsep=2pt, parsep=0pt]\\small
}{%
  \\end{itemize}\\vspace{3pt}
}
`;

export const FOLIO_MODERNCV_CLS = `% folio-moderncv.cls — Standalone CV class supporting all 5 moderncv styles
% Modeled after moderncv (Copyright Xavier Danaux & the moderncv team)
% Original license: LaTeX Project Public License (LPPL) v1.3c or later.
% Per LPPL v1.3c Section 6, this portable derivative is renamed folio-moderncv.cls
% and is not the official moderncv.cls release.
% Supports styles: casual, classic, oldstyle, banking, fancy
\\NeedsTeXFormat{LaTeX2e}
\\ProvidesClass{folio-moderncv}[2026/12/22 FolioTeX portable moderncv 5-style class]
\\LoadClass[10pt]{article}

\\RequirePackage[T1]{fontenc}
\\RequirePackage[utf8]{inputenc}
\\RequirePackage{geometry}
\\RequirePackage{xcolor}
\\RequirePackage{hyperref}
\\RequirePackage{enumitem}
\\RequirePackage{tabularx}
\\RequirePackage{array}
\\RequirePackage{lmodern}
\\RequirePackage{microtype}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\definecolor{mcaccent}{HTML}{1E40AF}
\\definecolor{mcmuted}{HTML}{4B5563}
\\definecolor{mcbg}{HTML}{F1F5F9}

\\newcommand{\\mcheadercasual}[3]{%
  \\begin{center}%
    {\\Huge\\bfseries #1}\\\\[2pt]%
    {\\large\\color{mcaccent}\\textit{#2}}\\\\[4pt]%
    {\\color{mcaccent}\\hrule height 1.2pt}%
    \\vspace{4pt}%
    {\\footnotesize\\color{mcmuted} #3}%
  \\end{center}%
  \\vspace{8pt}%
}

\\newcommand{\\mcheaderclassic}[3]{%
  \\begin{minipage}[t]{0.56\\linewidth}
    {\\Huge\\bfseries #1}\\\\[3pt]
    {\\large\\color{mcmuted}\\textit{#2}}
  \\end{minipage}%
  \\hfill
  \\begin{minipage}[t]{0.42\\linewidth}
    \\raggedleft\\small\\color{mcmuted} #3
  \\end{minipage}%
  \\vspace{10pt}
}

\\newcommand{\\mcheaderoldstyle}[3]{%
  \\begin{center}%
    {\\Huge\\scshape #1}\\\\[3pt]%
    {\\large\\color{mcmuted}\\textit{#2}}\\\\[4pt]%
    {\\small\\color{mcmuted} #3}%
  \\end{center}%
  \\vspace{6pt}%
  {\\color{mcmuted!50}\\hrule height 0.5pt}%
  \\vspace{8pt}%
}

\\newcommand{\\mcheaderbanking}[3]{%
  \\begin{center}%
    {\\Huge\\bfseries\\color{mcaccent} #1}\\\\[2pt]%
    {\\normalsize\\color{mcmuted} #2}\\\\[3pt]%
    {\\footnotesize\\color{mcmuted} #3}%
  \\end{center}%
  \\vspace{4pt}%
  {\\color{mcaccent}\\hrule height 0.8pt}%
  \\vspace{8pt}%
}

\\newcommand{\\mcheaderfancy}[3]{%
  \\noindent\\colorbox{mcbg}{%
    \\parbox{\\dimexpr\\linewidth-2\\fboxsep\\relax}{%
      \\vspace{4pt}%
      {\\Huge\\bfseries\\color{mcaccent} #1}\\\\[2pt]%
      {\\large\\color{mcmuted}\\textit{#2}}\\\\[4pt]%
      {\\footnotesize\\color{mcmuted} #3}%
      \\vspace{4pt}%
    }%
  }%
  \\vspace{10pt}%
}

\\newcommand{\\mcsection}[1]{%
  \\vspace{8pt}%
  \\noindent\\begin{tabularx}{\\linewidth}{@{}p{0.18\\linewidth}@{\\hspace{12pt}}X@{}}
    {\\color{mcaccent}\\rule{\\linewidth}{2.2pt}} & {\\large\\bfseries\\color{mcaccent} #1}
  \\end{tabularx}%
  \\vspace{4pt}%
}

\\newcommand{\\mcsectionbanking}[1]{%
  \\vspace{8pt}%
  {\\large\\bfseries\\color{mcaccent}\\MakeUppercase{#1}}\\\\[-4pt]%
  {\\color{mcaccent}\\rule{\\linewidth}{0.8pt}}%
  \\vspace{4pt}%
}

\\newcommand{\\mcsectionfancy}[1]{%
  \\vspace{8pt}%
  \\noindent\\colorbox{mcbg}{%
    \\parbox{\\dimexpr\\linewidth-2\\fboxsep\\relax}{%
      {\\large\\bfseries\\color{mcaccent} #1}%
    }%
  }%
  \\vspace{4pt}%
}

\\newcommand{\\mccventry}[5]{%
  \\noindent\\begin{tabularx}{\\linewidth}{@{}p{0.18\\linewidth}@{\\hspace{12pt}}X@{}}
    {\\small\\raggedleft\\color{mcmuted}#1\\par} & {\\textbf{#2}\\ifx\\relax#3\\relax\\else, \\textit{#3}\\fi\\ifx\\relax#4\\relax\\else\\hfill{\\small\\color{mcmuted}#4}\\fi#5}
  \\end{tabularx}%
  \\vspace{4pt}%
}

\\newcommand{\\mccventryfull}[5]{%
  \\textbf{#2}\\ifx\\relax#3\\relax\\else, \\textit{#3}\\fi\\hfill{\\small\\color{mcmuted}#1}\\\\%
  {\\small\\color{mcmuted}#4}#5%
  \\vspace{4pt}%
}
`;

export const FOLIO_AWESOME_CLS = `% folio-awesome.cls — Executive centered masthead CV class
% Styled after posquit0/Awesome-CV class (Copyright Claud D. Park / Byungjin Park)
% Original class license: LaTeX Project Public License (LPPL) v1.3c or later.
% Separate upstream sample content terms (CC BY-SA 4.0) do NOT apply here because
% FolioTeX replaces all sample content with original data.
% Per LPPL v1.3c Section 6, this adapted standalone file is renamed folio-awesome.cls.
\\NeedsTeXFormat{LaTeX2e}
\\ProvidesClass{folio-awesome}[2026/12/01 FolioTeX portable Awesome-CV-inspired class]
\\LoadClass[10pt]{article}

\\RequirePackage[T1]{fontenc}
\\RequirePackage[utf8]{inputenc}
\\RequirePackage{geometry}
\\RequirePackage{xcolor}
\\RequirePackage{hyperref}
\\RequirePackage{enumitem}
\\RequirePackage{helvet}
\\RequirePackage{lmodern}
\\RequirePackage{microtype}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\definecolor{awaccent}{HTML}{DC2626}
\\definecolor{awdark}{HTML}{111827}
\\definecolor{awmuted}{HTML}{4B5563}

\\newcommand{\\awesomeheader}[3]{%
  \\begin{center}%
    {\\Huge\\bfseries\\color{awdark} #1}\\\\[4pt]%
    {\\small\\bfseries\\color{awaccent}\\MakeUppercase{#2}}\\\\[5pt]%
    {\\footnotesize\\color{awmuted} #3}%
  \\end{center}%
  \\vspace{8pt}%
}

\\newcommand{\\awesomesection}[1]{%
  \\vspace{9pt}%
  {\\large\\bfseries\\color{awaccent}#1}\\hspace{6pt}{\\color{awmuted!45}\\hrulefill}%
  \\vspace{5pt}%
}

\\newcommand{\\awesomeentry}[4]{%
  {\\bfseries\\color{awdark}#1}\\hfill{\\small\\color{awmuted}#2}\\\\%
  {\\small\\color{awaccent}#3\\ifx\\relax#4\\relax\\else\\hfill\\color{awmuted}\\textit{#4}\\fi}%
  \\vspace{2pt}%
}

\\newenvironment{awesomelist}{%
  \\begin{itemize}[leftmargin=12pt, itemsep=1.5pt, topsep=2pt, parsep=0pt]\\small
}{%
  \\end{itemize}\\vspace{3pt}
}
`;

export const FOLIO_YAAC_CLS = `% folio-yaac.cls — Standalone class inspired by YAAC Another Awesome CV
% Derived from darwiin/yaac-another-awesome-cv (Copyright Christophe Roger)
% Licensed under Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0)
% https://creativecommons.org/licenses/by-sa/4.0/
% Modifications: Portable fonts & simplified single-column macros for LuaLaTeX/Tectonic.
\\NeedsTeXFormat{LaTeX2e}
\\ProvidesClass{folio-yaac}[2026/12/22 FolioTeX YAAC-derived class]
\\LoadClass[10pt]{article}

\\RequirePackage[T1]{fontenc}
\\RequirePackage[utf8]{inputenc}
\\RequirePackage{geometry}
\\RequirePackage{xcolor}
\\RequirePackage{hyperref}
\\RequirePackage{enumitem}
\\RequirePackage{helvet}
\\RequirePackage{lmodern}
\\RequirePackage{microtype}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\definecolor{yaacaccent}{HTML}{0E7490}
\\definecolor{yaacdark}{HTML}{0F172A}
\\definecolor{yaacmuted}{HTML}{475569}

\\newcommand{\\yaacheader}[3]{%
  \\begin{center}%
    {\\Huge\\bfseries\\color{yaacdark} #1}\\\\[3pt]%
    {\\large\\color{yaacaccent}\\bfseries #2}\\\\[4pt]%
    {\\footnotesize\\color{yaacmuted} #3}%
  \\end{center}%
  \\vspace{6pt}%
  {\\color{yaacaccent}\\hrule height 1pt}%
  \\vspace{8pt}%
}

\\newcommand{\\yaacsection}[1]{%
  \\vspace{8pt}%
  {\\large\\bfseries\\color{yaacaccent} #1}\\hspace{6pt}{\\color{yaacaccent!40}\\hrulefill}%
  \\vspace{4pt}%
}

\\newcommand{\\yaacentry}[4]{%
  {\\bfseries\\color{yaacdark}#1}\\hfill{\\small\\color{yaacaccent}#2}\\\\%
  {\\small\\color{yaacmuted}\\textbf{#3}\\ifx\\relax#4\\relax\\else\\hfill\\textit{#4}\\fi}%
  \\vspace{2pt}%
}

\\newenvironment{yaaclist}{%
  \\begin{itemize}[leftmargin=12pt, itemsep=1.5pt, topsep=2pt, parsep=0pt]\\small
}{%
  \\end{itemize}\\vspace{3pt}
}
`;

export const FOLIO_TWENTYSECONDS_CLS = `% folio-twentyseconds.cls — Standalone sidebar CV class
% Derived from spagnuolocarmine/TwentySecondsCurriculumVitae-LaTex (Copyright Carmine Spagnuolo)
% Licensed under the MIT License (https://opensource.org/licenses/MIT)
% Modifications: Portable paracol two-column sidebar without TikZ font dependencies.
\\NeedsTeXFormat{LaTeX2e}
\\ProvidesClass{folio-twentyseconds}[2026/12/22 FolioTeX Twenty Seconds CV class]
\\LoadClass[10pt]{article}

\\RequirePackage[T1]{fontenc}
\\RequirePackage[utf8]{inputenc}
\\RequirePackage{geometry}
\\RequirePackage{xcolor}
\\RequirePackage{hyperref}
\\RequirePackage{enumitem}
\\RequirePackage{paracol}
\\RequirePackage{helvet}
\\RequirePackage{lmodern}
\\RequirePackage{microtype}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\definecolor{tsaccent}{HTML}{0284C7}
\\definecolor{tsbg}{HTML}{F0F9FF}
\\definecolor{tsmuted}{HTML}{475569}

\\newcommand{\\tssection}[1]{%
  \\vspace{7pt}%
  {\\large\\bfseries\\color{tsaccent} #1}\\\\[-4pt]%
  {\\color{tsaccent}\\rule{\\linewidth}{1pt}}%
  \\vspace{4pt}%
}

\\newcommand{\\tsentry}[4]{%
  {\\bfseries #1}\\hfill{\\small\\color{tsaccent}#2}\\\\%
  {\\small\\textit{\\color{tsmuted}#3}\\ifx\\relax#4\\relax\\else\\hfill\\color{tsmuted}#4\\fi}%
  \\vspace{2pt}%
}

\\newenvironment{tslist}{%
  \\begin{itemize}[leftmargin=12pt, itemsep=1.5pt, topsep=2pt, parsep=0pt]\\small
}{%
  \\end{itemize}\\vspace{3pt}
}
`;

export const FOLIO_LIMECV_CLS = `% folio-limecv.cls — Standalone asymmetric two-column CV class
% Inspired by opieters/limecv (Copyright Olivier Pieters)
% Original license: LaTeX Project Public License (LPPL) v1.3c or later.
% Per LPPL v1.3c Section 6, this adapted standalone file is renamed folio-limecv.cls.
\\NeedsTeXFormat{LaTeX2e}
\\ProvidesClass{folio-limecv}[2026/12/22 FolioTeX LimeCV-inspired class]
\\LoadClass[10pt]{article}

\\RequirePackage[T1]{fontenc}
\\RequirePackage[utf8]{inputenc}
\\RequirePackage{geometry}
\\RequirePackage{xcolor}
\\RequirePackage{hyperref}
\\RequirePackage{enumitem}
\\RequirePackage{paracol}
\\RequirePackage{helvet}
\\RequirePackage{lmodern}
\\RequirePackage{microtype}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\definecolor{limeaccent}{HTML}{047857}
\\definecolor{limedark}{HTML}{111827}
\\definecolor{limemuted}{HTML}{4B5563}

\\newcommand{\\limeheader}[3]{%
  \\noindent\\colorbox{limeaccent}{%
    \\parbox{\\dimexpr\\linewidth-2\\fboxsep\\relax}{%
      \\vspace{6pt}%
      {\\Huge\\bfseries\\color{white} #1}\\\\[2pt]%
      {\\large\\color{white!90} #2}\\\\[4pt]%
      {\\footnotesize\\color{white!85} #3}%
      \\vspace{6pt}%
    }%
  }%
  \\vspace{10pt}%
}

\\newcommand{\\limesection}[1]{%
  \\vspace{7pt}%
  {\\large\\bfseries\\color{limeaccent}\\MakeUppercase{#1}}\\\\[-4pt]%
  {\\color{limeaccent}\\rule{\\linewidth}{1.1pt}}%
  \\vspace{4pt}%
}

\\newcommand{\\limeentry}[4]{%
  {\\bfseries\\color{limedark}#1}\\hfill{\\small\\color{limeaccent}#2}\\\\%
  {\\small\\color{limemuted}\\textit{#3}\\ifx\\relax#4\\relax\\else\\hfill#4\\fi}%
  \\vspace{2pt}%
}

\\newenvironment{limelist}{%
  \\begin{itemize}[leftmargin=12pt, itemsep=1.5pt, topsep=2pt, parsep=0pt]\\small
}{%
  \\end{itemize}\\vspace{3pt}
}
`;

export const FOLIO_AWESOME_PHD_CLS = `% folio-awesome-phd.cls — Standalone academic CV & 1-page scientist resume class
% Derived from LimHyungTae/Awesome-PhD-CV (Awesome-CV format by Claud D. Park, adapted by Hyungtae Lim)
% License: Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0)
% https://creativecommons.org/licenses/by-sa/4.0/
% Modifications: Portable fonts and dual cv/resume spacing macros for XeLaTeX/Tectonic.
\\NeedsTeXFormat{LaTeX2e}
\\ProvidesClass{folio-awesome-phd}[2026/12/23 FolioTeX Awesome-PhD-CV derived class]
\\LoadClass[10pt]{article}

\\RequirePackage[T1]{fontenc}
\\RequirePackage[utf8]{inputenc}
\\RequirePackage{geometry}
\\RequirePackage{xcolor}
\\RequirePackage{hyperref}
\\RequirePackage{enumitem}
\\RequirePackage{helvet}
\\RequirePackage{lmodern}
\\RequirePackage{microtype}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\definecolor{phdaccent}{HTML}{991B1B}
\\definecolor{phddark}{HTML}{111827}
\\definecolor{phdmuted}{HTML}{4B5563}

\\newcommand{\\phdheader}[3]{%
  \\begin{center}%
    {\\Huge\\bfseries\\color{phddark} #1}\\\\[3pt]%
    {\\small\\bfseries\\color{phdaccent}\\MakeUppercase{#2}}\\\\[4pt]%
    {\\footnotesize\\color{phdmuted} #3}%
  \\end{center}%
  \\vspace{6pt}%
  {\\color{phdaccent}\\hrule height 0.9pt}%
  \\vspace{6pt}%
}

\\newcommand{\\phdsection}[1]{%
  \\vspace{7pt}%
  {\\large\\bfseries\\color{phdaccent}#1}\\hspace{6pt}{\\color{phdmuted!45}\\hrulefill}%
  \\vspace{3pt}%
}

\\newcommand{\\phdentry}[4]{%
  {\\bfseries\\color{phddark}#1}\\hfill{\\small\\color{phdmuted}#2}\\\\%
  {\\small\\color{phdaccent}\\textit{#3}\\ifx\\relax#4\\relax\\else\\hfill\\color{phdmuted}#4\\fi}%
  \\vspace{1.5pt}%
}

\\newenvironment{phdlist}{%
  \\begin{itemize}[leftmargin=12pt, itemsep=1.2pt, topsep=1.5pt, parsep=0pt]\\small
}{%
  \\end{itemize}\\vspace{2pt}
}
`;

export const FOLIO_ACADEMIC_SANGMIN_CLS = `% folio-academic-sangmin.cls — Standalone research CV class
% Derived from concrete-sangminlee/academic-cv-template (Copyright Sangmin Lee)
% Inherited upstream base: Awesome-CV by Claud D. Park
% License: Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0)
% https://creativecommons.org/licenses/by-sa/4.0/
% Modifications: Portable fonts and standardized section/entry macros.
\\NeedsTeXFormat{LaTeX2e}
\\ProvidesClass{folio-academic-sangmin}[2026/12/23 FolioTeX academic-cv-template derived class]
\\LoadClass[10pt]{article}

\\RequirePackage[T1]{fontenc}
\\RequirePackage[utf8]{inputenc}
\\RequirePackage{geometry}
\\RequirePackage{xcolor}
\\RequirePackage{hyperref}
\\RequirePackage{enumitem}
\\RequirePackage{helvet}
\\RequirePackage{lmodern}
\\RequirePackage{microtype}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\definecolor{smaccent}{HTML}{1E3A8A}
\\definecolor{smdark}{HTML}{0F172A}
\\definecolor{smmuted}{HTML}{475569}

\\newcommand{\\smheader}[3]{%
  {\\Huge\\bfseries\\color{smdark} #1}\\\\[2pt]%
  {\\large\\color{smaccent}\\bfseries #2}\\\\[3pt]%
  {\\footnotesize\\color{smmuted} #3}%
  \\vspace{6pt}%
  {\\color{smaccent}\\hrule height 1.1pt}%
  \\vspace{6pt}%
}

\\newcommand{\\smsection}[1]{%
  \\vspace{8pt}%
  {\\large\\bfseries\\color{smaccent}\\MakeUppercase{#1}}\\\\[-4pt]%
  {\\color{smaccent}\\rule{\\linewidth}{0.9pt}}%
  \\vspace{3pt}%
}

\\newcommand{\\smentry}[4]{%
  {\\bfseries\\color{smdark}#1}\\hfill{\\small\\color{smaccent}#2}\\\\%
  {\\small\\color{smmuted}\\textbf{#3}\\ifx\\relax#4\\relax\\else\\hfill\\textit{#4}\\fi}%
  \\vspace{1.5pt}%
}

\\newenvironment{smlist}{%
  \\begin{itemize}[leftmargin=12pt, itemsep=1.2pt, topsep=1.5pt, parsep=0pt]\\small
}{%
  \\end{itemize}\\vspace{2pt}
}
`;

export function getClsFileForTemplate(templateId: TemplateId): { filename: string; content: string } | null {
  if (templateId.startsWith('moderncv-')) {
    return { filename: 'folio-moderncv.cls', content: FOLIO_MODERNCV_CLS };
  }
  switch (templateId) {
    case 'deedy':
      return { filename: 'folio-deedy.cls', content: FOLIO_DEEDY_CLS };
    case 'altacv':
    case 'altacv-academic':
      return { filename: 'folio-altacv.cls', content: FOLIO_ALTACV_CLS };
    case 'awesome':
      return { filename: 'folio-awesome.cls', content: FOLIO_AWESOME_CLS };
    case 'awesome-phd-cv':
    case 'awesome-phd-resume':
      return { filename: 'folio-awesome-phd.cls', content: FOLIO_AWESOME_PHD_CLS };
    case 'academic-cv-sangmin':
      return { filename: 'folio-academic-sangmin.cls', content: FOLIO_ACADEMIC_SANGMIN_CLS };
    case 'yaac':
      return { filename: 'folio-yaac.cls', content: FOLIO_YAAC_CLS };
    case 'twentyseconds':
      return { filename: 'folio-twentyseconds.cls', content: FOLIO_TWENTYSECONDS_CLS };
    case 'limecv':
      return { filename: 'folio-limecv.cls', content: FOLIO_LIMECV_CLS };
    default:
      return null;
  }
}
