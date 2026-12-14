"""Small Windows launcher for the local screenshot reader."""
import datetime
import json
import os
from pathlib import Path
import queue
import subprocess
import sys
import threading
import tkinter as tk
from tkinter import filedialog, messagebox, ttk
import webbrowser

HERE = Path(__file__).resolve().parent
SITE = HERE.parents[1]


def main():
    accounts = json.JSONDecoder().raw_decode((SITE/'rosters.js').read_text(encoding='utf-8').split('=',1)[1].lstrip())[0]
    window = tk.Tk()
    window.title('MCOC — Leitor de prints')
    window.geometry('720x480')
    frame = ttk.Frame(window, padding=20)
    frame.pack(fill='both', expand=True)
    ttk.Label(frame, text='Ler prints do elenco', font=('Segoe UI',18,'bold')).pack(anchor='w')
    ttk.Label(frame, text='No jogo, filtre uma conta e uma raridade. Capture cartões completos, com o PI visível.', wraplength=660).pack(anchor='w',pady=10)
    ttk.Label(frame,text='Conta').pack(anchor='w')
    account = ttk.Combobox(frame,values=[a['name'] for a in accounts],state='readonly')
    account.current(0)
    account.pack(fill='x')
    ttk.Label(frame,text='Raridade selecionada no jogo').pack(anchor='w',pady=(12,0))
    stars = ttk.Combobox(frame,values=['6 estrelas','7 estrelas'],state='readonly')
    stars.current(0)
    stars.pack(fill='x')
    files = []
    selected = tk.StringVar(value='Nenhum print selecionado.')
    ttk.Label(frame,textvariable=selected,wraplength=660).pack(anchor='w',pady=12)
    def choose():
        files[:] = filedialog.askopenfilenames(title='Prints da mesma conta e raridade',filetypes=[('Imagens','*.png *.jpg *.jpeg *.webp')])
        selected.set(f'{len(files)} print(s) selecionado(s).')
    ttk.Button(frame,text='Escolher prints…',command=choose).pack(anchor='w')
    status = tk.StringVar(value='O processamento é local. Depois da leitura você confere os recortes e exporta os dados.')
    ttk.Label(frame,textvariable=status,wraplength=660).pack(anchor='w',pady=16)
    results = queue.Queue()
    def run():
        if not files:
            messagebox.showinfo('Escolha os prints','Selecione ao menos uma imagem.')
            return
        account_id = accounts[account.current()]['id']
        rarity = str(6+stars.current())
        stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
        output = SITE.parent/'IMPORTADOR-PRINTS'/'leituras'/f'{account_id}-{rarity}-{stamp}'
        executable = Path(sys.executable)
        if executable.name.lower() == 'pythonw.exe':
            executable = executable.with_name('python.exe')
        command = [str(executable),str(HERE/'parse_roster.py'),*files,'--account',account_id,'--stars',rarity,'--output',str(output)]
        button.config(state='disabled')
        status.set('Lendo os prints… A primeira execução pode baixar os modelos de reconhecimento.')
        def worker():
            try:
                result = subprocess.run(command, capture_output=True, text=True, encoding='utf-8', errors='replace',
                    env={**os.environ,'PYTHONIOENCODING':'utf-8'},
                    creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
                results.put((result.returncode, result.stdout+result.stderr, output/'revisao.html'))
            except Exception as error:
                results.put((1,str(error),None))
        threading.Thread(target=worker,daemon=True).start()
    button = ttk.Button(frame,text='Ler e abrir revisão',command=run)
    button.pack(anchor='w')
    def poll():
        try:
            code, text, report = results.get_nowait()
            button.config(state='normal')
            if code:
                status.set('A leitura não terminou. Confira os detalhes e tente novamente.')
                messagebox.showerror('Falha na leitura',text[-3000:])
            else:
                status.set('Revisão pronta. Confira os cartões, exporte a seleção revisada e importe o JSON no site.')
                webbrowser.open(report.as_uri())
        except queue.Empty:
            pass
        window.after(300,poll)
    window.after(300,poll)
    window.mainloop()


if __name__ == '__main__':
    main()
