let SpeechRuleJS = {
    name: "旁白/角色对话",
    id: "ttsrv.multi_voice",
    author: "零号TTS",
    version: 5,
    tags: {narration: "旁白", dialogue: "对话"},

    handleText(text, tagsData) {
        // 构建 人名 -> {tag, id} 映射，用于把具体人物对话分配到指定音色
        const nameMap = {};
        if (tagsData) {
            for (const tagKey in tagsData) {
                const groups = tagsData[tagKey] || {};
                for (const k in groups) {
                    (groups[k] || []).forEach(it => {
                        const n = String(it && it.value || "").trim();
                        if (n) nameMap[n] = { tag: tagKey, id: it.id };
                    });
                }
            }
        }

        // 代词/泛指词不算具体人物
        const PRONOUN = new Set([
            "他","她","它","我","你","您","这","那","谁","有人","众人","大家","那人","这人",
            "男人","女人","老者","少年","少女","男子","女子","姑娘","小伙","母亲","父亲",
            "自己","对方","旁人","别人","掌柜","和尚","道士","老头","老太太","孩子","小子",
            "大王","陛下","大人","师父","师傅","师兄","师姐","师弟","师妹"
        ]);

        const list = [];
        const re = /([“"])([\s\S]*?)([”"])/g;
        const VERB = "(?:说道|问道|答道|笑道|怒道|冷声道|淡淡道|轻声道|大声道|小声说|轻声说|喊道|叫道|吼道|说|道|问|答|喊|叫)";
        // 前置说话人：引号前的 "张三说道：" / "张三问："
        const prefixRe = new RegExp("([\\u4e00-\\u9fa5A-Za-z0-9·]{1,6}?)" + VERB + "\\s*[:：]?\\s*$");
        // 后置说话人：引号后紧跟 "张三说。"（后面必须是句末标点/空白/结尾，避免误吞下一个对话）
        const suffixRe = new RegExp("^\\s*([\\u4e00-\\u9fa5A-Za-z0-9·]{1,6}?)" + VERB + "(?=[。.!！?？,，;；\\s]|$)");

        const isBlank = (s) => s.replace(/[\s\u3000。.!！?？,，;；:：、“”…—\-]+/g, '').length === 0;

        let last = 0;
        let m;
        while ((m = re.exec(text)) !== null) {
            const before = text.slice(last, m.index);
            const inner = m[2];

            // 前置说话人
            const pm = before.match(prefixRe);
            let name = "";
            if (pm && !PRONOUN.has(pm[1])) name = pm[1];

            // 后置说话人
            const afterStart = m.index + m[0].length;
            const after = text.slice(afterStart, afterStart + 12);
            const sm = after.match(suffixRe);
            let suffixName = "";
            if (sm && !PRONOUN.has(sm[1])) suffixName = sm[1];
            if (!name && suffixName) name = suffixName;

            // 旁白（去掉说话人标记）
            let narration = before;
            if (pm) narration = before.slice(0, before.length - pm[0].length);
            narration = narration.trim();
            if (narration && !isBlank(narration)) list.push({text: narration, tag: "narration", id: 0});

            // 对话：命中名单就分配该角色音色，否则归 dialogue 随机
            const hit = nameMap[name];
            list.push({text: inner, tag: hit ? hit.tag : "dialogue", id: hit ? hit.id : 0});

            if (sm) {
                last = afterStart + (sm.index || 0) + sm[0].length;
            } else {
                last = afterStart;
            }
        }
        const tail = text.slice(last).trim();
        if (tail && !isBlank(tail)) list.push({text: tail, tag: "narration", id: 0});

        return list;
    },

    splitText(text) {
        let separatorStr = "。？?！!;；"

        let list = []
        let tmpStr = ""
        text.split("").forEach((char, index) => {
            tmpStr += char

            if (separatorStr.includes(char)) {
                list.push(tmpStr)
                tmpStr = ""
            } else if (index === text.length - 1) {
                list.push(tmpStr);
            }
        })

        return list.filter(item =>  item.replace(/[“”]/g, '').trim().length > 0);
    }

};
