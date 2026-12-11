/**
 * Filler words left out of "Words you couldn't stop saying", so the list shows how you talk, not grammar.
 * English, Arabic, and Kurdish (Sorani and Badini, in Arabic and Latin letters). Lower case.
 */
export const STOPWORDS = new Set(`
i me my mine you your yours u ur we us our he him his she her it its they them their the a an and or but nor
to of in on at for with from by as into about up out off over than then so if that this these those there here
is are was were be been being am im i'm i'll i've i'd do does did done doing have has had having not no don't dont
didn't didnt can't cant won't wont isn't isnt it's thats that's what's whats there's theres you're youre ur
will would can could should shall may might must just also too very all any some each what which who whom whose
how why when where get got go going went gonna one ones s t m d ll re ve
https http www com
في من على الى إلى عن مع و او أو ان أن إن انا أنا انت أنت انتي هو هي هم نحن هذا هذه ذلك تلك ما لا لم لن كان كانت
قد ثم هل عند حتى اللي الي التي الذي بس كل شي شيء يا اي أي
لە بە و بۆ کە ئەو ئەم من تۆ ئێمە ئەوان ئەوە ئەمە هەر لەگەڵ تا یان وەک دە ئا ئەز تو ژ ل د کو دێ نە ب بو ڤێ وێ ئەڤ ئەڤە ڤی
ez tu min te ew em hûn hun wî wi wê we ji li di bi bo ku ka ya yê ye yên yen ne na w u ve vê ev eve
ba la wa aw awa away awan ama amay amana har harchi bas niya nia nya nye mn to agar ager bw bu bwo bwa bun ta haya haye hya
enja inja ay esa esta ista yan ke ki chi chee chon da de yaka yek zor lagal lagel lera lawe lewe ish hich hech
`.trim().split(/\s+/));
