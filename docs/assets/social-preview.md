# GitHub social preview

`social-preview.svg` is the source graphic for the repository social
preview (1280x640, NodCord branding: dark background, cyan `#35C5E3`,
orange `#F5A623`, split N mark). It shows the NodCord wordmark, a short
English description and the domain `nodcord.uplytech.de`. It contains
no emojis and no usage figures.

## Setting it on GitHub

GitHub accepts PNG, JPG or GIF files under 1 MB for the social preview,
so export the SVG to a 1280x640 PNG first, for example with Inkscape or
any SVG rasteriser, then:

1. Open the repository on GitHub and go to **Settings**.
2. Stay on the **General** page and scroll to **Social preview**.
3. Choose **Edit**, then **Upload an image** and select the exported
   1280x640 PNG.
4. Verify the saved preview is shown in the Social preview section and
   that shared repository links render the new image.

The setting itself cannot be changed through the GitHub API; it is a
repository-settings step in the web interface.
