"""Build a JVM harness from pinned client source. Does not modify either client.
Whole selector/models/cache bodies are used, with platform state/storage stubs.
Parser and fallback function bodies are extracted verbatim (resource fallback
text and repository-backed default arguments are replaced, recorded below).
This is source-contract execution, NOT native UI/engine validation.
"""
import pathlib,sys,json,hashlib,subprocess
out=pathlib.Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
root=pathlib.Path(sys.argv[1]); records=[]
def read(rel):
 p=root/'composeApp/src'/rel
 b=p.read_bytes(); records.append({'path':str(p.relative_to(root)),'sha256':hashlib.sha256(b).hexdigest()})
 return b.decode()
def write(name,text): (out/name).write_text(text)
common='commonMain/kotlin/com/nuvio/app/'
for name in ['StreamModels.kt','StreamAutoPlaySelector.kt','StreamAutoPlayModels.kt']:
 write(name,read(common+'features/streams/'+name))
cache=read(common+'features/streams/StreamLinkCacheRepository.kt')
cache=cache.replace('internal expect fun epochMs(): Long','internal fun epochMs(): Long = 1000000L')
write('StreamLinkCacheRepository.kt',cache)
parser=read('fullCommonMain/kotlin/com/nuvio/app/features/plugins/runtime/PluginRuntime.kt')
start=parser.index('    private fun parseJsonResults('); end=parser.index('    private suspend fun <T> runWhenSearchActive',start)
parser=parser[start:end].replace('private fun parseJsonResults','fun parseJsonResults')
parser=parser.replace('runBlocking { getString(Res.string.generic_unknown) }','"Unknown"')
write('Parser.kt','package com.nuvio.app.features.streams\nimport kotlinx.serialization.json.*\nimport com.nuvio.app.features.plugins.*\nobject Parser { private val json=Json\n'+parser+'\n}')
plugin=read(common+'features/plugins/PluginModels.kt')
start=plugin.index('data class PluginRuntimeResult(');end=plugin.index('data class PluginsUiState(',start)
write('PluginResults.kt','package com.nuvio.app.features.plugins\nimport kotlinx.serialization.Serializable\n'+plugin[start:end])
fetch=read(common+'features/streams/StreamFetchSupport.kt')
start=fetch.index('internal fun PluginRuntimeResult.toStreamItem('); end=fetch.index('internal fun List<StreamItem>',start)
write('ToStream.kt','package com.nuvio.app.features.streams\nimport com.nuvio.app.features.plugins.*\n'+fetch[start:end])
fallback=read(common+'features/player/PlayerScreenRuntimeSourceFallback.kt')
start=fallback.index('internal fun nextSourceFallbackCandidate(')
fallback=fallback[start:]
body=fallback[fallback.index('): StreamItem? {'):]
signature='''internal fun nextSourceFallbackCandidate(streams:List<StreamItem>,settings:PlayerSettingsUiState,triedKeys:Set<String>,failedAddonId:String?,failedInfoHash:String?,installedAddonNames:Set<String> = emptySet(),debridEnabled:Boolean = true,activeResolverProviderId:String? = null'''
actions=read(common+'features/player/PlayerScreenRuntimeSourceActions.kt')
start=actions.index('internal fun StreamItem.playerSourceIdentityKey(')
# Balanced function extraction for the identity helper; no expression rewriting.
end=actions.index('\n}',start)+2
write('Fallback.kt','package com.nuvio.app.features.player\nimport com.nuvio.app.features.streams.*\n'+signature+body+'\n'+actions[start:end])
write('Build.kt','package com.nuvio.app.core.build\nobject AppFeaturePolicy { var p2pEnabled=false }')
write('Servers.kt','package com.nuvio.app.features.servers\ndata class Item(val key:String="server") { fun encode()=key }; data class ServerPlaybackTarget(val item:Item=Item(),val mediaSourceId:String?=null)')
write('Usenet.kt','package com.nuvio.app.features.usenet\nobject UsenetRepository { val isSupported=false }; object UsenetPlayback { fun isMarkedUnavailable(s:com.nuvio.app.features.streams.StreamItem)=false }')
write('Scraper.kt','package com.nuvio.app.features.plugins\ndata class PluginScraper(val id:String,val name:String)')
write('Storage.kt','''package com.nuvio.app.features.streams
internal object StreamLinkCacheStorage { private val data=mutableMapOf<String,String>(); fun loadEntry(k:String)=data[k]; fun saveEntry(k:String,p:String){data[k]=p};fun removeEntry(k:String){data.remove(k)} }
''')
write('Settings.kt','''package com.nuvio.app.features.player
import com.nuvio.app.features.streams.*
data class PlayerSettingsUiState(val streamAutoPlayMode:StreamAutoPlayMode=StreamAutoPlayMode.FIRST_STREAM,val streamAutoPlayRegex:String=".*",val streamAutoPlaySource:StreamAutoPlaySource=StreamAutoPlaySource.ALL_SOURCES,val streamAutoPlaySelectedAddons:Set<String> = emptySet(),val streamAutoPlaySelectedPlugins:Set<String> = emptySet())
''')
# Pin call-site evidence too: the complete navigation/UI/next-episode files are
# reviewed, not executed by this small JVM harness.
for p in ['StreamDestination.kt','features/player/PlayerNextEpisodeAutoPlay.kt','features/streams/StreamsScreen.kt','features/player/PlayerStreamList.kt']:
 read(common+p)
record={'commit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip(),'sources':records,'adaptations':['cache clock/storage stubbed','P2P feature flag mutable; server/Usenet/platform repositories stubbed','parser Unknown resource text substituted','fallback repository default arguments supplied by harness; original body unchanged'],'nativeValidated':False}
(out/'provenance.json').write_text(json.dumps(record,indent=2)+'\n')
