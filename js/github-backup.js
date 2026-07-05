/* ==========================================================================
   গিটহাব ব্যাকআপ মডিউল
   GitHub Contents API ব্যবহার করে ডাটা JSON ফাইল হিসেবে আপলোড/ডাউনলোড করে।
   টোকেন ব্রাউজারের localStorage-এ রাখা হয় — শুধু নিজের ডিভাইসে ব্যবহার করুন,
   এবং সম্ভব হলে fine-grained token (শুধু নির্দিষ্ট রিপোতে অ্যাক্সেস) ব্যবহার করুন।
   ========================================================================== */

const GitHubBackup = {
  apiBase: "https://api.github.com",

  _headers(token) {
    return {
      "Authorization": `Bearer ${token}`,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
  },

  // বর্তমান ফাইলের sha বের করা (আপডেট করতে হলে GitHub-এর sha লাগে)
  async _getFileSha({ owner, repo, path, token }) {
    const url = `${this.apiBase}/repos/${owner}/${repo}/contents/${encodeURIComponent(path)}`;
    const res = await fetch(url, { headers: this._headers(token) });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`ফাইল খোঁজায় সমস্যা (কোড ${res.status})`);
    const json = await res.json();
    return json.sha;
  },

  // ডাটা আপলোড / আপডেট করা
  async backup({ owner, repo, path, token, data }) {
    if (!owner || !repo || !path || !token) {
      throw new Error("গিটহাব ইউজারনেম, রিপো, পাথ ও টোকেন — সবগুলো ঘর পূরণ করুন।");
    }
    const sha = await this._getFileSha({ owner, repo, path, token });
    const content = btoa(unescape(encodeURIComponent(JSON.stringify(data, null, 2))));
    const url = `${this.apiBase}/repos/${owner}/${repo}/contents/${encodeURIComponent(path)}`;
    const body = {
      message: `হিসাবখাতা ব্যাকআপ — ${new Date().toISOString()}`,
      content
    };
    if (sha) body.sha = sha;

    const res = await fetch(url, {
      method: "PUT",
      headers: { ...this._headers(token), "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`ব্যাকআপ ব্যর্থ হয়েছে (কোড ${res.status}): ${errText.slice(0, 150)}`);
    }
    return true;
  },

  // ডাটা ফিরিয়ে আনা
  async restore({ owner, repo, path, token }) {
    if (!owner || !repo || !path || !token) {
      throw new Error("গিটহাব ইউজারনেম, রিপো, পাথ ও টোকেন — সবগুলো ঘর পূরণ করুন।");
    }
    const url = `${this.apiBase}/repos/${owner}/${repo}/contents/${encodeURIComponent(path)}`;
    const res = await fetch(url, { headers: this._headers(token) });
    if (res.status === 404) {
      throw new Error("এই নামে কোনো ব্যাকআপ ফাইল পাওয়া যায়নি।");
    }
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`পুনরুদ্ধার ব্যর্থ হয়েছে (কোড ${res.status}): ${errText.slice(0, 150)}`);
    }
    const json = await res.json();
    const decoded = decodeURIComponent(escape(atob(json.content.replace(/\n/g, ""))));
    return JSON.parse(decoded);
  }
};
