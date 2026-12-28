if (new URLSearchParams(location.search).has("workspace")) {
  document.title = "TraceLens • Architecture";
  void import("./main");
} else void import("./Landing");
