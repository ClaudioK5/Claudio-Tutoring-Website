"""Deterministic JSON -> LaTeX -> PDF. Python 3.10+, TeX Live. No AI calls."""
from __future__ import annotations
import argparse, json, os, re, shutil, subprocess, tempfile
from pathlib import Path
from jsonschema import validate

HERE = Path(__file__).resolve().parent
# Allow math commands only; never accept arbitrary TeX source or user-supplied preambles.
COMMANDS = set(r'''frac dfrac tfrac sqrt sum prod int iint iiint oint lim limsup liminf infty pi alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi rho sigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega partial nabla sin cos tan cot arcsin arccos arctan sinh cosh tanh exp log ln min max sup inf det dim ker gcd arg mod pmod bmod pm mp times cdot div le leq ge geq neq ne approx sim simeq equiv propto ll gg to mapsto rightarrow leftarrow Rightarrow Leftarrow Leftrightarrow Longrightarrow Longleftarrow Longleftrightarrow iff implies in notin subset subseteq supset supseteq cup cap setminus emptyset varnothing forall exists neg land lor lnot mid vert Vert lvert rvert lVert rVert langle rangle lceil rceil lfloor rfloor left right big Big bigg Bigg bigl bigr Bigl Bigr middle text mathrm mathbf mathit mathsf mathcal mathbb boldsymbol operatorname overline underline hat widehat bar vec dot ddot tilde widetilde underbrace overbrace boxed binom dbinom tbinom cases begin end quad qquad ldots cdots vdots ddots dots limits nolimits displaystyle textstyle scriptstyle overset underset stackrel colon hbar ell Re Im angle degree circ perp parallel check slash percent'''.split())
ENVS = {'aligned','alignedat','gathered','split','cases','matrix','pmatrix','bmatrix','Bmatrix','vmatrix','Vmatrix','smallmatrix'}
ESC = {'\\':r'\textbackslash{}','{':r'\{','}':r'\}','$':r'\$','&':r'\&','#':r'\#','%':r'\%','_':r'\_','^':r'\textasciicircum{}','~':r'\textasciitilde{}'}

def plain(value):
    if not isinstance(value,str): raise ValueError('Expected text string')
    if len(value)>12000 or any(ord(c)<32 and c not in '\n\t' for c in value): raise ValueError('Invalid text')
    return ''.join(ESC.get(c,c) for c in value)

def math(value):
    if not isinstance(value,str) or not value.strip() or len(value)>5000: raise ValueError('Invalid math string')
    if any(c in value for c in ('$','%','#','\x00','^^')): raise ValueError('Forbidden character in math')
    # Strictly parse every backslash token, including single-character control symbols.
    for match in re.finditer(r'\\([A-Za-z]+|[^A-Za-z])', value):
        c=match.group(1)
        if c not in COMMANDS and c not in {'\\',',',';',':','!',' ','{','}','|','_'}:
            raise ValueError(f'Unsupported math command: {c}')
    if value.endswith('\\') and not value.endswith('\\\\'): raise ValueError('Trailing backslash')
    stack=[]
    for match in re.finditer(r'\\(begin|end)\s*\{([^{}]+)\}',value):
        typ,env=match.groups()
        if env not in ENVS: raise ValueError(f'Unsupported environment: {env}')
        if typ=='begin': stack.append(env)
        elif not stack or stack.pop()!=env: raise ValueError('Unbalanced math environment')
    if stack or len(re.findall(r'\\(?:begin|end)\b',value))!=len(re.findall(r'\\(?:begin|end)\s*\{[^{}]+\}',value)): raise ValueError('Malformed math environment')
    depth=0
    for token in re.finditer(r'\\[{}]|[{}]',value):
        if token.group()=='{': depth+=1
        elif token.group()=='}':
            depth-=1
            if depth<0: raise ValueError('Unbalanced braces')
    if depth: raise ValueError('Unbalanced braces')
    return value

def rich(value):
    """Plain Italian prose with optional inline \\(...\\) math, not raw LaTeX."""
    if not isinstance(value,str): raise ValueError('Expected string')
    parts=re.split(r'(\\\(.*?\\\))',value,flags=re.S)
    return ''.join(r'\('+math(x[2:-2])+r'\)' if x.startswith(r'\(') and x.endswith(r'\)') else plain(x) for x in parts)

def display(m): return '\\[\n'+math(m)+'\n\\]\n'

def cell(c):
    if isinstance(c,dict): return r'\('+math(c['math'])+r'\)'
    return rich(c)

def table(t):
    heads=t['headers']; rows=t['rows']; n=len(heads)
    if not 1<=n<=6 or len(rows)>30 or any(len(row)!=n for row in rows): raise ValueError('Invalid table dimensions')
    return '\\begin{center}\n\\begin{tabular}{'+'|'.join(['c']*n)+'}\n'+' & '.join(cell(c) for c in heads)+r' \\ \hline'+'\n'+'\n'.join(' & '.join(cell(c) for c in row)+r' \\' for row in rows)+'\n\\end{tabular}\n\\end{center}\n'

def diagram(d):
    # Optional deterministic vector circle, using numeric degrees (not AI-generated drawing code).
    if d.get('kind')!='unit_circle': raise ValueError('Unsupported diagram type')
    def angle(x):
        x=float(x)
        if not -3600<=x<=3600: raise ValueError('Invalid angle')
        return f'{x:.5f}'
    lines=[r'\begin{center}',r'\textbf{\color{CTGraphite}Cerchio goniometrico}\par',r'\begin{tikzpicture}[x=1.8cm,y=1.8cm]',r'\draw[gray!65,thin,->] (-1.45,0)--(1.45,0) node[right] {$x$};',r'\draw[gray!65,thin,->] (0,-1.3)--(0,1.3) node[above] {$y$};',r'\draw[CTGraphite,thick] (0,0) circle (1);']
    for a in d.get('arcs',[]):
        s,e=angle(a['start_deg']),angle(a['end_deg']); lines.append(r'\draw[CTAmber,line width=1.5pt] ('+s+r':1) arc[start angle='+s+',end angle='+e+',radius=1];')
    for p in d.get('points',[]):
        a=angle(p['angle_deg']); fill='CTAmber' if p.get('closed',True) else 'white'
        lines += [r'\draw[gray!35,thin] (0,0)--('+a+':1);',r'\draw[CTAmber,fill='+fill+'] ('+a+':1) circle (1.7pt);',r'\node[font=\scriptsize] at ('+a+r':1.20) {$'+math(p['label_math'])+'$};']
    lines += [r'\end{tikzpicture}',r'\end{center}']; return '\n'.join(lines)+'\n'

def blocks(items):
    out=[]
    for b in items:
        typ=b['type']
        if typ=='text': out.append(rich(b['text'])+'\\par\n')
        elif typ=='math': out.append(display(b['math']))
        elif typ=='table': out.append(table(b))
        elif typ=='diagram': out.append(diagram(b))
        else: raise ValueError(f'Unknown block: {typ}')
    return ''.join(out)

def render_tex(spec):
    ex=spec['exercises']; mode=spec.get('solution_mode','detailed')
    if not isinstance(ex,list) or not 1<=len(ex)<=50: raise ValueError('Invalid number of exercises')
    if spec.get('exercise_count',len(ex))!=len(ex): raise ValueError('Exercise count mismatch')
    if mode not in {'detailed','results'}: raise ValueError('Invalid solution_mode')
    traces=[]; solutions=[]; prev=None
    for i,e in enumerate(ex,1):
        if e.get('number',i)!=i: raise ValueError('Exercise numbering must be consecutive')
        level=e['level']
        if level!=prev:
            if prev is not None: traces.append(r'\end{enumerate}')
            traces += [r'\ctlevel{'+plain(level)+'}',r'\begin{enumerate}[start='+str(i)+']']
            solutions.append(r'\Needspace{7\baselineskip}\ctlevel{'+plain(level)+'}')
            prev=level
        trace=rich(e.get('trace_text','')); m=e.get('trace_math','')
        if not (trace or m): raise ValueError('Missing exercise statement')
        if m: trace+=(' ' if trace else '')+r'\(\displaystyle '+math(m)+r'\)'
        traces.append(r'\item '+trace+'\n'+blocks(e.get('trace_blocks',[])))
        sol=[r'\begin{ctsolution}{Esercizio '+f'{i:02d}'+r'\hspace{1.5em}'+plain(e['title'])+'}',r'\textbf{Traccia.} '+trace+r'\par',blocks(e.get('trace_blocks',[]))]
        steps=e.get('steps',[])
        if mode=='detailed':
            if not steps: raise ValueError(f'Missing steps for exercise {i}')
            for j,s in enumerate(steps,1):
                if s.get('title'): sol.append(r'\ctstep{'+str(j)+' - '+plain(s['title'])+'.}')
                sol.append(blocks(s['blocks']))
        result=e['result']; rt=result.get('text',''); rm=result.get('math','')
        if not (rt or rm): raise ValueError(f'Missing result for exercise {i}')
        sol.append(r'\ctconclusion '+rich(rt)+r'\par')
        if rm: sol.append(display(r'\boxed{'+math(rm)+'}'))
        if mode=='detailed': sol.append(blocks(e.get('after_result',[])))
        sol.append(r'\end{ctsolution}'); solutions.extend(sol)
    traces.append(r'\end{enumerate}')
    values={'SUBJECT':plain(spec['subject']),'SHORT_TITLE':plain(spec['short_title']),'TITLE':plain(spec['title']),'DESCRIPTION':rich(spec['description']),'PART_TOPIC':plain(spec['part_topic']),'TRACE_INTRO':rich(spec['trace_intro']),'SOLUTION_TITLE':plain('Soluzioni dettagliate' if mode=='detailed' else 'Risultati finali')+' - '+plain(spec['part_topic']),'SOLUTION_INTRO':rich(spec['solution_intro']),'TRACES':'\n'.join(traces),'METHOD':blocks(spec.get('method',[])) if mode=='detailed' else '', 'SOLUTIONS':'\n'.join(solutions)}
    # Header-only variables. No changes to the JSON contract or academic content.
    title_len = len(spec['short_title'])
    size = 37 if title_len <= 24 else 30 if title_len <= 40 else 24 if title_len <= 65 else 19
    description = spec['description'].casefold()
    difficulty = 'Difficoltà crescente' if 'difficoltà crescente' in description else 'Livello universitario'
    values.update(BANNER_SIZE=str(size), BANNER_LEADING=str(size+2),
                  EXERCISE_COUNT=str(len(ex)), BANNER_DIFFICULTY=plain(difficulty),
                  BANNER_MODE=plain('Soluzioni dettagliate' if mode=='detailed' else 'Risultati finali'))
    template=(HERE/'golden.tex').read_text(encoding='utf-8')
    return re.sub(r'@@([A-Z_]+)@@',lambda m:values[m.group(1)],template)

def build_from_spec(spec:dict, output_path:str|Path|None=None, *, timeout:int=90)->bytes:
    """Return PDF bytes; optionally write a copy. Compilation failures are never published."""
    validate(spec, json.loads((HERE/'spec.schema.json').read_text(encoding='utf-8')))
    tex=render_tex(spec)
    with tempfile.TemporaryDirectory(prefix='ct-') as tmp:
        root=Path(tmp); (root/'book.tex').write_text(tex,encoding='utf-8')
        env=dict(os.environ,openin_any='p',openout_any='p',TEXMFOUTPUT=tmp)
        cmd=['pdflatex','-no-shell-escape','-halt-on-error','-interaction=nonstopmode','-file-line-error','book.tex']
        for _ in range(2):
            p=subprocess.run(cmd,cwd=root,env=env,capture_output=True,timeout=timeout)
            if p.returncode: raise RuntimeError('LaTeX compilation failed:\n'+p.stdout.decode(errors='replace')[-6500:])
        log=(root/'book.log').read_text(errors='replace')
        if 'Missing character:' in log: raise RuntimeError('Missing glyph detected in LaTeX output')
        # Fail large overflows rather than silently clip formulas; tiny typography warnings are tolerated.
        for w in re.findall(r'Overfull \\hbox \(([\d.]+)pt too wide\)',log):
            if float(w)>2: raise RuntimeError('Horizontal overflow: '+w+' pt; split the formula or shorten the text')
        pdf=(root/'book.pdf').read_bytes()
        if not pdf.startswith(b'%PDF-'): raise RuntimeError('Invalid PDF')
    if output_path is not None: Path(output_path).write_bytes(pdf)
    return pdf

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('spec',type=Path);parser.add_argument('output',type=Path);parser.add_argument('--tex',type=Path)
    a=parser.parse_args(); spec=json.loads(a.spec.read_text(encoding='utf-8'))
    if a.tex: a.tex.write_text(render_tex(spec),encoding='utf-8')
    build_from_spec(spec,a.output)
