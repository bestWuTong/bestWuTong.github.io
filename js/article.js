/**
 * 代码块「复制」按钮
 * ------------------------------------------------------------------
 * 纯原生实现，不依赖 jQuery。
 * 脚本在 <head> 中同步加载，所以所有 DOM 操作都等到 DOMContentLoaded。
 */
(function () {
	"use strict";

	var BUTTON_CLASS = "btn-pre-copy";
	var LABEL_IDLE = "复制";
	var LABEL_DONE = "复制成功";
	var LABEL_FAIL = "复制失败";

	/**
	 * 兜底方案：非安全上下文（file:// 或 http）拿不到异步剪贴板，
	 * 改用隐藏的 textarea + execCommand。
	 */
	function legacyCopy(text) {
		var area = document.createElement("textarea");
		area.value = text;
		area.setAttribute("readonly", "");
		area.style.position = "fixed";
		area.style.top = "-1000px";
		area.style.left = "-1000px";
		area.style.opacity = "0";
		document.body.appendChild(area);
		area.select();

		var ok = false;
		try {
			ok = document.execCommand("copy");
		} catch (error) {
			ok = false;
		}
		document.body.removeChild(area);
		return ok;
	}

	/** 复制文本，统一返回 Promise。 */
	function copyText(text) {
		if (navigator.clipboard && window.isSecureContext) {
			return navigator.clipboard.writeText(text).catch(function () {
				if (!legacyCopy(text)) throw new Error("copy failed");
			});
		}
		return legacyCopy(text) ? Promise.resolve() : Promise.reject(new Error("copy failed"));
	}

	/** 取代码块的纯文本，按钮本身在 code 之外，不会被带进去。 */
	function readCode(pre) {
		var code = pre.querySelector("code");
		return (code || pre).textContent || "";
	}

	function hasButton(pre) {
		for (var i = 0; i < pre.children.length; i++) {
			if (pre.children[i].classList.contains(BUTTON_CLASS)) return true;
		}
		return false;
	}

	function attachButton(pre) {
		if (hasButton(pre)) return;

		var button = document.createElement("span");
		button.className = BUTTON_CLASS;
		button.textContent = LABEL_IDLE;
		button.setAttribute("role", "button");
		button.setAttribute("tabindex", "0");
		button.setAttribute("aria-label", "复制代码");

		var resetTimer = 0;

		function flash(label) {
			button.textContent = label;
			window.clearTimeout(resetTimer);
			resetTimer = window.setTimeout(function () {
				button.textContent = LABEL_IDLE;
			}, 1500);
		}

		function run() {
			copyText(readCode(pre)).then(
				function () {
					flash(LABEL_DONE);
				},
				function () {
					flash(LABEL_FAIL);
				}
			);
		}

		button.addEventListener("click", function (event) {
			event.preventDefault();
			event.stopPropagation();
			run();
		});

		// 键盘可访问：按钮是 span，需要自己处理 Enter / 空格。
		button.addEventListener("keydown", function (event) {
			if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
				event.preventDefault();
				run();
			}
		});

		pre.insertBefore(button, pre.firstChild);
	}

	function init() {
		var blocks = document.querySelectorAll("pre");
		for (var i = 0; i < blocks.length; i++) {
			attachButton(blocks[i]);
		}
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", init);
	} else {
		init();
	}

	/**
	 * 兼容历史页面里的 onclick="selectAll(this)"。
	 * 目前站内没有调用点，保留以免旧页面失效。
	 */
	window.selectAll = function (element) {
		if (element && typeof element.select === "function") element.select();
	};
})();
