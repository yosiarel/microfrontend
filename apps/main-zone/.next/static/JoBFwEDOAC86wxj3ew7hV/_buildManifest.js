self.__BUILD_MANIFEST = {
  "__rewrites": {
    "afterFiles": [
      {
        "source": "/:locale(en|id)/shop"
      },
      {
        "source": "/:locale(en|id)/shop/:path*"
      },
      {
        "source": "/:locale(en|id)/cart"
      },
      {
        "source": "/:locale(en|id)/checkout/:path*"
      },
      {
        "source": "/:locale(en|id)/blog"
      },
      {
        "source": "/:locale(en|id)/blog/:path*"
      },
      {
        "source": "/:locale(en|id)/faq"
      },
      {
        "source": "/:locale(en|id)/contact"
      },
      {
        "source": "/:locale(en|id)/testimonials"
      },
      {
        "source": "/:locale(en|id)/admin"
      },
      {
        "source": "/:locale(en|id)/admin/:path*"
      }
    ],
    "beforeFiles": [],
    "fallback": []
  },
  "sortedPages": [
    "/_app",
    "/_error"
  ]
};self.__BUILD_MANIFEST_CB && self.__BUILD_MANIFEST_CB()