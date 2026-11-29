import pathlib,subprocess,sys,shutil,os
here=pathlib.Path(__file__).resolve().parent
tools=pathlib.Path(os.environ.get('DIAGNOSTIC_TOOLS','/workspace/diagnostic-tools'))
profiles=[('mobile',pathlib.Path(sys.argv[1]),'6a4c781f4a901a0c7488f5f8a4c9ac08357dc0ce'),('desktop',pathlib.Path(sys.argv[2]),'1ece6d7ae5dbda29d0ab05952375692a56d81078'),('desktop-release',pathlib.Path(sys.argv[3]),'04c94b54334c6ad2a1b18f48393d2a31e0dda2fc')]
libs=str(tools/'json.jar')+':'+str(tools/'serialization.jar')
for name,root,commit in profiles:
 assert subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()==commit, 'Unexpected client revision'
 out=tools/name
 subprocess.run([sys.executable,str(here/'prepare.py'),str(root),str(out)],check=True)
 shutil.copy(here/'Main.kt',out/'Main.kt')
 command=[str(tools/'kotlinc/bin/kotlinc'),*[str(p) for p in out.glob('*.kt')],'-cp',libs,'-Xplugin='+str(tools/'kotlinc/lib/kotlinx-serialization-compiler-plugin.jar'),'-include-runtime','-d',str(out/'contract.jar')]
 subprocess.run(command,check=True)
 result=subprocess.run(['java','-cp',str(out/'contract.jar')+':'+libs,'com.nuvio.app.features.streams.MainKt',str(here/'rows.json')],text=True,capture_output=True,check=True)
 print(name+': '+result.stdout.strip())
 shutil.copy(out/'provenance.json',here.parent/'reports'/('client-'+name+'-provenance.json'))
 (here.parent/'reports'/('client-'+name+'-tests.txt')).write_text(result.stdout+result.stderr)
