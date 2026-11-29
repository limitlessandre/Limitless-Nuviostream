package com.nuvio.app.features.streams

import com.nuvio.app.features.plugins.PluginScraper
import com.nuvio.app.features.player.*
import com.nuvio.app.core.build.AppFeaturePolicy
import kotlinx.serialization.json.*
import java.io.File

// Executes actual pinned client selectors/models/parser/cache/fallback bodies
// on the JVM with platform dependencies stubbed. Not a native UI/player test.
fun main(args:Array<String>) {
  var checks=0
  fun verify(ok:Boolean,why:String){check(ok){why}; checks++}
  val fixtures=Json.parseToJsonElement(File(args[0]).readText()).jsonObject
  fun parsed(key:String)=Parser.parseJsonResults(fixtures.getValue(key).toString())
    .map{it.toStreamItem(PluginScraper("limitless-kisskh","KissKH"))}
  fun select(rows:List<StreamItem>,mode:StreamAutoPlayMode,pattern:String=".*",binge:Boolean=false,only:Boolean=false,debrid:Boolean=true)=
    StreamAutoPlaySelector.selectAutoPlayStream(rows,mode,pattern,StreamAutoPlaySource.ALL_SOURCES,
      emptySet(),emptySet(),emptySet(),"same-group",binge,only,debrid,null)
  val icon=parsed("legacyKiss").single()
  val sentinel=parsed("legacyWco").single()
  val good=parsed("genuine").single()
  verify(icon.isSelectableForPlayback(true),"Reproduce unsafe favicon manual eligibility")
  verify(select(listOf(icon),StreamAutoPlayMode.REGEX_MATCH,"DIAG")==icon,"Reproduce regex diagnostic match")
  val groupedIcon=icon.copy(behaviorHints=StreamBehaviorHints(bingeGroup="same-group"))
  verify(select(listOf(groupedIcon),StreamAutoPlayMode.REGEX_MATCH,"NO_MATCH",true)==groupedIcon,"Reproduce regex bypass by binge preference")
  verify(select(listOf(groupedIcon),StreamAutoPlayMode.REGEX_MATCH,"NO_MATCH",true,true)==groupedIcon,"Reproduce early next-episode binge-only bypass")
  for(p2p in listOf(false,true))for(debrid in listOf(false,true)) {
    AppFeaturePolicy.p2pEnabled=p2p
    verify(!sentinel.isSelectableForPlayback(debrid),"Legacy WCO sentinel excluded by manual predicate")
    for(mode in listOf(StreamAutoPlayMode.FIRST_STREAM,StreamAutoPlayMode.REGEX_MATCH)) {
      verify(select(listOf(icon),mode,debrid=debrid)==icon,"Legacy icon is unsafe in both modes")
      verify(select(listOf(sentinel),mode,debrid=debrid)==null,"Legacy sentinel shared selector exclusion")
      for(key in listOf("kissFailure","wcoFailure","aotFailure")) {
        val rows=parsed(key)
        verify(rows.isEmpty(),"Candidate diagnostic not admitted by parser: $key")
        verify(rows.none{it.isSelectableForPlayback(debrid)},"Candidate manual selection: $key")
        verify(select(rows,mode,debrid=debrid)==null,"Candidate regular autoplay: $key")
        verify(select(rows,mode,"NO_MATCH",true,true,debrid)==null,"Candidate early next-episode/binge: $key")
        verify(select(rows,mode,"NO_MATCH",true,false,debrid)==null,"Candidate regex/preference selection: $key")
        val settings=PlayerSettingsUiState(streamAutoPlayMode=mode)
        verify(nextSourceFallbackCandidate(rows,settings,emptySet(),null,null,debridEnabled=debrid)==null,"Candidate playback fallback: $key")
        // Only real admitted streams can reach save in these fresh result tests.
        val cacheKey="$key-$p2p-$debrid-$mode"
        rows.forEach{StreamLinkCacheRepository.save(cacheKey,it.url.orEmpty(),it.streamLabel,it.addonName,it.addonId)}
        verify(StreamLinkCacheRepository.getValid(cacheKey,10000)==null,"Fresh candidate diagnostic not cached: $key")
        verify(select(listOf(good)+rows,mode,debrid=debrid)==good,"Genuine source preserved: $key")
      }
    }
  }
  val settings=PlayerSettingsUiState()
  verify(nextSourceFallbackCandidate(listOf(icon),settings,emptySet(),null,null)==icon,"Reproduce unsafe legacy fallback")
  verify(nextSourceFallbackCandidate(listOf(good),settings,emptySet(),null,null)==good,"Genuine fallback preserved")
  verify(good.behaviorHints.proxyHeaders?.request?.get("Referer")=="https://player.invalid/","Header mapping preserved")
  verify(good.externalSubtitles.single().url=="https://subs.invalid/en.vtt","Subtitle mapping preserved")
  // Explicit application limitation: provider code is not called by cache reuse.
  for(row in listOf(icon,sentinel)) {
    StreamLinkCacheRepository.save("stale",row.url.orEmpty(),row.streamLabel,row.addonName,row.addonId)
    verify(StreamLinkCacheRepository.getValid("stale",10000)?.url==row.url,"Document stale cache still admits legacy diagnostic")
    StreamLinkCacheRepository.remove("stale")
    verify(StreamLinkCacheRepository.getValid("stale",10000)==null,"Cache cleanup removes stale diagnostic")
  }
  println("PASS $checks source-contract assertions; native UI/player not validated; stale cache vulnerability reproduced")
}
