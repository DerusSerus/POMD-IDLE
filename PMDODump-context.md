# Repository Context: PMDODump

## Meta

- **Repository**: [https://github.com/audinowho/PMDODump](https://github.com/audinowho/PMDODump)
- **Framework**: Sqlite
- **Generated**: 2026-11-13T15:48:31Z
- **Token budget**: 200,000
- **Files scanned**: 162
- **Files analyzed**: 62

## Architecture Overview

**PMDODump** is a Sqlite project written primarily in sqlite, cs, txt, py. The repository contains 62 analyzed files organized across 6 top-level modules. Core source files: 42. Most-imported modules: DataGenerator, Scripts, .github. Entry points detected: deploy.yml, requirements.txt. Architectural layers detected: model, factory, config.

## Entry Points & Configuration

### LICENSE
- Summary: Utility | [database]

*Code excerpt*

```
Copyright (c) Audino 2021

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### README.md
- Summary: Utility | [database]

*Code excerpt*

```markdown
# PMD: Origins #

Open source Pokémon roguelike with modding tools.

## Thread on Pokécommunity
https://www.pokecommunity.com/showthread.php?p=10325347

## Wiki
https://wiki.pmdo.pmdcollab.org/Main_Page


# Download
https://github.com/audinowho/PMDODump/releases

# How to Run
Follow the instructions inside the `README.txt` file in the game folder.

# Repository
This repository contains only code that builds the data used in PMDO, its updater, and scripts that are run to deploy it.  It does not contain the base engine of the game!  The submodules supply those things:

## Submodules
* PMDC: Contains battle system code roguelike engine that PMDO runs on.
* DumpAsset: Contains the full asset data for PMDO.
* RawAsset: Contains unconverted graphics.

## Pull all submodules recursively.
* Run `git submodule update --init --recursive` to get all the submodules.
* You may need to regenerate NuGet packages for the RogueEssence solution first, before building.

## Building Game
* Run `dotnet publish -c Release -r win-x86 PMDC/PMDC/PMDC.csproj` to publish to Windows x86.
* Run `dotnet publish -c Release -r win-x64 PMDC/PMDC/PMDC.csproj` to publish to Windows.
* Run `dotnet publish -c Release -r linux-x64 PMDC/PMDC/PMDC.csproj` to publish to Linux.
* Run `dotnet publish -c Release -r osx-x64 PMDC/PMDC/PMDC.csproj` to publish to Mac.
* Files will appear in the `publish` folder.

## Building Server
* Run `dotnet publish -c Release -r win-x64 PMDC/RogueEssence/WaypointServer/WaypointServer.csproj` to publish to Windows.
* Run `dotnet publish -c Release -r linux-x64 PMDC/RogueEssence/WaypointServer/WaypointServer.csproj` to publish to Linux.

## Building Installer/Updater
* Run `dotnet publish -c Release -r win-x64 PMDOSetup/PMDOSetup.csproj` to publish to Windows.
* Run `dotnet publish -c Release -r linux-x64 PMDOSetup/PMDOSetup.csproj` to publish to Linux.
* Run `dotnet publish -c Release -r osx-x64 PMDOSetup/PMDOSetup.csproj` to publish to Mac.
* Files will appear in the `publish` folder.

## Projects
DataGenerator and MapGenTest are two projects not meant to be deployed.
* DataGenerator is used to construct data files of all dungeons, Pokémon, etc.
* MapGenTest is used to bulk test and debug dungeon maps.

## DataGenerator Deployment Order
* One-time: Run `-itemprep` to generate monster/status/element tables needed for items.
* Run `Scripts/item_sync.py` to update exclusive item spreadsheet with data generated above. It will generate a csv of exclusive items to be used in the `-dump` step.

* Reserialize Skills and Monster (Or regenerate Monster) using `-reserialize Skill` or `-reserialize Monster`
* Dump all data using `-dump`.  It depends on the csv of exclusive items to generate that exclusive items (item creation). It also generates an XML to map species to family items (spawning lookup), and a common_gen.lua containing tables of generic trades and specific trades.

* Generate tables for string merge with `-strings out`.
* Sync the translation table using `Scripts/strings_sync.py`
* Uptake tables for string merge with `-strings in`.
```

### CHANGELOG.md
- Summary: Utility

*Code excerpt*

```markdown
# 0.8.13 Changes #

* Storage can be filtered using [S] button
* Aqua Tail, Avalanche, Icicle Crash: Removes Lava
* Tutor menu loads more efficiently
* Fixed an issue with audino's dialogue
* Modding: Map warps are more easily replaced for ground maps
* Modding: Expose ways to modify music and sound pitch in real time.
* Modding: Custom dungeon restrictions
```

### .github/workflows/deploy.yml
- Summary: Utility

*Code excerpt*

```yaml
name: deploy
on:
  push:
    tags:
      - '*'

jobs:
  build_deploy:
    name: Build and Deploy
    runs-on: ubuntu-latest
    steps:
      - name: checkout
        uses: actions/checkout@v2
        with:
          fetch-depth: 0
      - name: Setup .NET SDK
        uses: actions/setup-dotnet@v1.7.2
        with:
          dotnet-version: 8.0.x
      - name: Submodules
        run: git submodule update --init --recursive PMDC/
      - name: Restore
        run: dotnet restore
      - name: Build Windows PMDOSetup x86
        run: dotnet publish -c Release -r win-x86 PMDOSetup/PMDOSetup.csproj
      - name: Build Windows PMDOSetup
        run: dotnet publish -c Release -r win-x64 PMDOSetup/PMDOSetup.csproj
      - name: Build Linux PMDOSetup
        run: dotnet publish -c Release -r linux-x64 PMDOSetup/PMDOSetup.csproj
      - name: Build Mac PMDOSetup
        run: dotnet publish -c Release -r osx-x64 PMDOSetup/PMDOSetup.csproj
      - name: Zip Windows PMDOSetup x86
        run: cd publish/win-x86/;zip -r setup-windows-x86.zip PMDOSetup/
      - name: Zip Windows PMDOSetup
        run: cd publish/win-x64/;zip -r setup-windows-x64.zip PMDOSetup/
      - name: Zip Linux PMDOSetup
        run: cd publish/linux-x64/;zip -r setup-linux-x64.zip PMDOSetup/
      - name: Zip Mac PMDOSetup
        run: cd publish/osx-x64/;zip -r setup-osx-x64.zip PMDOSetup/
      - name: Set Version
        run: echo "version=$(sed -En 's,<\AssemblyVersion>(.+)</AssemblyVersion>,\1,p' DataGenerator/DataGenerator.csproj)" >> $GITHUB_OUTPUT
        id: version
      - name: Create Release
        uses: actions/create-release@v1
        id: create_release
        with:
          draft: false
          prerelease: false
          release_name: ${{ steps.version.outputs.version }}
          tag_name: ${{ github.ref }}
          body_path: CHANGELOG.md
        env:
          GITHUB_TOKEN: ${{ github.token }}
      - name: Upload Windows x86 PMDOSetup
        uses: actions/upload-release-asset@v1
        env:
          GITHUB_TOKEN: ${{ github.token }}
        with:
          upload_url: ${{ steps.create_release.outputs.upload_url }}
          asset_path: ./publish/win-x86/setup-windows-x86.zip
          asset_name: setup-windows-x86.zip
          asset_content_type: application/zip
      - name: Upload Windows PMDOSetup
        uses: actions/upload-release-asset@v1
        env:
          GITHUB_TOKEN: ${{ github.token }}
        with:
          upload_url: ${{ steps.create_release.outputs.upload_url }}
          asset_path: ./publish/win-x64/setup-windows-x64.zip
          asset_name: setup-windows-x64.zip
          asset_content_type: application/zip
      - name: Upload Linux PMDOSetup
        uses: actions/upload-release-asset@v1
        env:
          GITHUB_TOKEN: ${{ github.token }}
        with:
          upload_url: ${{ steps.create_release.outputs.upload_url }}
          asset_path: ./publish/linux-x64/setup-linux-x64.zip
          asset_name: setup-linux-x64.zip
          asset_content_type: application/zip
      - name: Upload Mac PMDOSetup
        uses: actions/upload-release-asset@v1
        env:
          GITHUB_TOKEN: ${{ github.token }}
        with:
          upload_url: ${{ steps.create_release.outputs.upload_url }}
          asset_path: ./publish/osx-x64/setup-osx-x64.zip
          asset_name: setup-osx-x64.zip
          asset_content_type: application/zip
```

### DataAsset/String/changelog.txt
- Summary: Utility

*Code excerpt*

```
Sheet: Hardcode

Sheet: Content

Sheet: Script

Sheet: Abilities

Sheet: Items

Sheet: MapStatuses

Sheet: Moves
    * Erased contents of 0895-aqua_cutter-0001|data.Desc

Sheet: Statuses

Sheet: Tiles

Sheet: Excl Names

Sheet: Excl Effects

Sheet: Zones

Sheet: Maps

Sheet: GroundMaps
```

### Scripts/README_sprites.txt
- Summary: Utility

*Code excerpt*

```
Introduction:

Sprites and portraits are mass imported from SpriteCollab and funneled into the Sprites and Portraits folder in RawAsset.  It uses transfer.json to determine which sprites to move and where.
It also grabs from a Custom folder using custom_transfer.json

Run sprite_sync.py to initiate.  This script automatically updates transfer.json to include newly added nodes from the Spritebot's tracker.json, but does not touch custom_transfer.json
It prints out the diffs that were detected from each import.
It does not do deletions; only replacements.
```

### Scripts/README_localization.txt
- Summary: Utility | [database]

*Code excerpt*

```
Introduction:

Localization is done by gathering all of the strings in the Project, and putting them onto a google Spreadsheet.
The Spreadsheet is then updated by the translators, and those tables are copied back into the Project.
There are many places where strings need to be copied to and from.  run_sync.py is a script that is created to do all of that automatically.

How to use:

In order to run this script, you will need to follow the Prerequisites and Step 1 of Google Sheets API setup:
https://developers.google.com/sheets/api/quickstart/python

Copy the client_secret.json to the working directory.

You must then get the ID of the google Spreadsheet (found in tis URL) containing the translation data and save it to a file named sheet_id.txt, also in the working directory.

Before you run the script, you must write out all of the move, item, ability etc. names into a table.  You can achieve this by running the main application with "-strings" as an argument.
They will appear in the /temp/ folder, one directory level above this script.

All of the files we've generated so far are in the .ignore file so don't worry about them showing up in source control.

Finally, you can run the script string_sync.py
It will read the state of the google sheets, and the state of the strings in the Project, merging them together and writing back to both.
This means that both the Project strings and the strings in the google doc are affected in one step.


The auto-merge code in string_sync uses the following rules for merging:
* If there's a new string key that was added to the Project, it will be added to the Spreadsheet.
* If there's a string key missing in the Project that exists in the Spreadsheet, it will be removed from the Spreadsheet.
* If the english (aka, the default) translation in the Project is different from the translation on the Spreadsheet, then the english translation on the Spreadsheet is updated, and the other translations are marked red (R234 G153 B153).
* The Project writes all english translations to the google Spreadsheet without question.
* The google Spreadsheet writes all non-english translations to the Project without question.
* The script can detect potential renames. If an english string from one key matches the english string of another key form the past, it will ask the user to resolve them manually.
* The script assumes that the keys in the Spreadsheet have been organized to be in lexicographic case-insensitive order.  If they aren't, then the script will throw an error!
* You cannot add any non-english translations to the Project directly unless you expect them to be overwritten by the script the next time it's run.  The google Spreadsheet writes all non-english translations to the Project without question!
```

### Scripts/requirements.txt
- Summary: Utility

*Code excerpt*

```
httplib2>=0.14.0
google-api-python-client>=1.7.11
oauth2client>=4.1.3
Pillow>=9.1.1
```

## Core Source

### PMDOSetup/Program.cs
- Summary: Model | [database, filesystem, process]

*Code excerpt*

```
namespace PMDOSetup
    public class Release
        public string Name { get; set; }
        public string Tag_Name {get; set;}
        public string Body {get; set;}
    class Program
        static string updaterPath;
        static string updaterExe;
        static string curVerRepo;
        static string assetSubmodule;
        static string exeSubmodule;
        static List<string> filesToDelete;
        static List<string> executableFiles;
        static string saveDir;
        static string saveBackupDir;
        static Version lastUpdaterVersion;
        static Version lastVersion;
        static int argNum;
        static void Main()
                            else if (argNum == 2)
                            else if (argNum == 3)
                            else if (argNum == 4)
                            else if (argNum == 5)
                    else if (choice == ConsoleKey.D2)
                    else if (choice == ConsoleKey.D3)
                    else if (choice == ConsoleKey.D4)
                    else if (choice == ConsoleKey.D5)
        static void UpdateUpdater()
        static bool DownloadIncomplete;
        static object lockObj = new object();
        private static void Wc_DownloadProgressChanged(object sender, DownloadProgressChangedEventArgs e)
        private static void Wc_DownloadFileCompleted(object sender, System.ComponentModel.AsyncCompletedEventArgs e)
        static Release GetSpecificRelease()
                    else if (keyInfo.Key == ConsoleKey.RightArrow && offset + 9 < releases.Count)
                    else if (keyInfo.Key == ConsoleKey.Escape)
        static void Update(bool force, Release specificRelease)
                else if (force)
        static void Unzip(string tempExe, string destRoot, int sourceDepth)
        static void RenameRezip(string tempExe)
        private static void zipRecursive(ZipArchive archive, string unzipPath, string destPath)
        private static void copyFilesRecursively(DirectoryInfo source, DirectoryInfo target)
        static void ReadKey()
        static void LoadXml()
        static void DefaultXml()
        static void SaveXml()
        static bool DeleteWithExclusions(string path)
        static bool isExcluded(string path)
        private static string GetCurrentPlatform()
        private static void appendConfigNode(XmlDocument doc, XmlNode parentNode, string name, string text)
        private static string FileSizeToPrettyString(double fileSize)
```

### DataGenerator/GenPath.cs
- Summary: Utility

*Code excerpt*

```
namespace DataGenerator
    public static class GenPath
        public static string DATA_GEN_PATH = "DataAsset/";
        public static string WIKI_PATH { get => DATA_GEN_PATH + "Wiki/"; }
        public static string TL_PATH { get => DATA_GEN_PATH + "String/"; }
        public static string ITEM_PATH { get => DATA_GEN_PATH + "Item/"; }
        public static string MONSTER_PATH { get => DATA_GEN_PATH + "Monster/"; }
        public static string ZONE_PATH { get => DATA_GEN_PATH + "Zone/"; }
```

### DataGenerator/Program.cs
- Summary: Model | [filesystem, process]

*Code excerpt*

```
namespace DataGenerator
    class Program
        static void Main()
                    else if (args[ii] == "-raw")
                    else if (args[ii] == "-gen")
                    else if (args[ii].ToLower() == "-wiki")
                    else if (args[ii] == "-index")
                    else if (args[ii] == "-strings")
                        else if (args[ii] == "in")
                    else if (args[ii] == "-itemprep")
                    else if (args[ii] == "-zoneprep")
                    else if (args[ii] == "-monsterprep")
                    else if (args[ii] == "-reserialize")
                    else if (args[ii] == "-dump")
                    else if (args[ii] == "-dumpmin")
                    else if (args[ii] == "-preconvert")
        private static DataManager.DataType addTypeDependency(DataManager.DataType type, DataManager.DataType depended, DataManager.DataType dependsOn)
                type |= dependsOn;
```

### DataGenerator/Data/AIInfo.cs
- Summary: Utility

*Code excerpt*

```
namespace DataGenerator.Data
    public static class AIInfo
        public static void AddAIData()
        public static void AddMinAIData()
```

### DataGenerator/Data/MapStatusInfo.cs
- Summary: Utility | [filesystem]

*Code excerpt*

```
namespace DataGenerator.Data
    public static class MapStatusInfo
        public const int MAX_MAP_STATUSES = 50;
        public static void AddMapStatusData()
        public static void AddMinMapStatusData()
        public static MapStatusData GetMapStatusData(int ii)
            else if (ii == 1)
            else if (ii == 2)
            else if (ii == 3)
            else if (ii == 4)
            else if (ii == 5)
            else if (ii == 6)
            else if (ii == 7)
            else if (ii == 8)
            else if (ii == 9)
            else if (ii == 10)
            else if (ii == 11)
            else if (ii == 12)
            else if (ii == 13)
            else if (ii == 14)
            else if (ii == 15)
            else if (ii == 16)
            else if (ii == 17)
            else if (ii == 18)
            else if (ii == 19)
            else if (ii == 20)
            else if (ii == 21)
            else if (ii == 22)
            else if (ii == 23)
            else if (ii == 24)
            else if (ii == 25)
            else if (ii == 27)
            else if (ii == 28)
            else if (ii == 29)
            else if (ii == 30)
            else if (ii == 31)
            else if (ii == 32)
            else if (ii == 33)
            else if (ii == 34)
            else if (ii == 35)
            else if (ii == 37)
            else if (ii == 38)
            else if (ii == 39)
            else if (ii == 40)
            else if (ii == 41)
            else if (ii == 42)
            else if (ii == 43)
            else if (ii == 44)
            else if (ii == 45)
            else if (status.Name.DefaultText != "")
```

### DataGenerator/Data/DataInfo.cs
- Summary: Model | [filesystem]

*Code excerpt*

```
namespace DataGenerator.Data
    public static class DataInfo
        public const int N_E = PreTypeEvent.N_E;
        public const int NVE = PreTypeEvent.NVE;
        public const int NRM = PreTypeEvent.NRM;
        public const int S_E = PreTypeEvent.S_E;
        public static void AddUniversalEvent()
        public static void AddMinUniversalEvent()
        public static void AddUniversalData()
        public static void AddEditorOps()
        public static void AddSystemFX()
        public static void AddMinSystemFX()
        public static void DeleteIndexedData(string subPath)
        public static void DeleteData(string path)
```

### DataGenerator/Data/ElementInfo.cs
- Summary: Utility

*Code excerpt*

```
namespace DataGenerator.Data
    public static class ElementInfo
        public enum Element
        public const int MAX_ELEMENTS = 19;
        public static void AddElementData()
        public static void AddMinElementData()
```

### DataGenerator/Data/RankInfo.cs
- Summary: Utility

*Code excerpt*

```
namespace DataGenerator.Data
    public static class RankInfo
        public enum TeamRank
        public static int[] RANK_NEXT = new int[] { 1,
        public const int MAX_GROUPS = 12;
        public static void AddRankData()
                else if (ii == (int)TeamRank.Normal)
                else if (ii == (int)TeamRank.Bronze)
                else if (ii == (int)TeamRank.Silver)
        public static void AddMinRankData()
```

### DataGenerator/Data/ItemInfo.cs
- Summary: Model

*Code excerpt*

```
namespace DataGenerator.Data
    public class ItemInfo
        public const int MAX_NORMAL_ITEMS = 700;
        public const int MAX_INIT_EXCL_ITEMS = 900;
        public const int MAX_ITEMS = 2500;
        public static void AddItemData()
        public static void AddMinItemData()
        public static void AddCalculatedItemData()
        public static (string, ItemData) GetItemData(int ii)
            else if (ii == 1)
            else if (ii == 2)
            else if (ii == 3)
            else if (ii == 4)
            else if (ii == 5)
            else if (ii == 6)
            else if (ii == 7)
            else if (ii == 8)
            else if (ii == 9)
            else if (ii == 10)
            else if (ii == 11)
            else if (ii == 12)
            else if (ii == 13)
            else if (ii == 14)
            else if (ii == 15)
            else if (ii == 16)
            else if (ii == 17)
            else if (ii == 18)
            else if (ii == 19)
            else if (ii == 20)
            else if (ii == 21)
            else if (ii == 22)
            else if (ii == 23)
            else if (ii == 24)
            else if (ii == 25)
            else if (ii == 26)
            else if (ii == 27)
            else if (ii == 28)
            else if (ii == 29)
            else if (ii == 30)
            else if (ii == 31)
            else if (ii == 32)
            else if (ii == 33)
            else if (ii == 34)
            else if (ii == 35)
            else if (ii == 36)
            else if (ii == 37)
            else if (ii == 38)
            else if (ii == 39)
            else if (ii == 40)
            else if (ii == 41)
            else if (ii == 42)
            else if (ii == 43)
            else if (ii == 44)
            else if (ii == 45)
            else if (ii == 46)
            else if (ii == 47)
            else if (ii == 48)
            else if (ii == 49)
            else if (ii == 50)
            else if (ii == 51)
            else if (ii == 52)
            else if (ii == 53)
            else if (ii == 72)
            else if (ii == 73)
            else if (ii == 74)
            else if (ii == 75)
            else if (ii == 76)
            else if (ii == 77)
            else if (ii == 78)
            else if (ii == 79)
            else if (ii == 80)
            else if (ii == 81)
            else if (ii == 82)
            else if (ii == 83)
            else if (ii == 84)
            else if (ii == 85)
            else if (ii == 86)
            else if (ii == 87)
            else if (ii == 88)
            else if (ii == 89)
            else if (ii == 90)
            else if (ii == 91)
            else if (ii == 92)
            else if (ii == 93)
            else if (ii == 94)
            else if (ii == 100)
            else if (ii == 101)
            else if (ii == 102)
            else if (ii == 103)
            else if (ii == 104)
            else if (ii == 105)
            else if (ii == 106)
            else if (ii == 107)
            else if (ii == 108)
            else if (ii == 109)
            else if (ii == 110)
            else if (ii == 111)
            else if (ii == 112)
            else if (ii == 113)
            else if (ii == 114)
            else if (ii == 115)
            else if (ii == 116)
            else if (ii == 117)
            else if (ii == 118)
            else if (ii == 119)
            else if (ii == 150)
            else if (ii == 151)
            else if (ii == 152)
            else if (ii == 153)
            else if (ii == 154)
            else if (ii == 155)
            else if (ii == 156)
            else if (ii == 157)
            else if (ii == 158)
            else if (ii == 159)
            else if (ii == 160)
            else if (ii == 161)
            else if (ii == 162)
            else if (ii == 163)
            else if (ii == 164)
            else if (ii == 165)
            else if (ii == 166)
            else if (ii == 167)
            else if (ii == 168)
            else if (ii == 169)
            else if (ii == 170)
            else if (ii == 171)
            else if (ii == 172)
            else if (ii == 173)
            else if (ii == 174)
            else if (ii == 175)
            else if (ii == 176)
            else if (ii == 177)
            else if (ii == 178)
            else if (ii == 179)
            else if (ii == 180)
            else if (ii == 181)
            else if (ii == 182)
            else if (ii == 183)
            else if (ii == 184)
            else if (ii == 185)
            else if (ii == 186)
            else if (ii == 200)
            else if (ii == 201)
            else if (ii == 202)
            else if (ii == 203)
            else if (ii == 204)
            else if (ii == 205)
            else if (ii == 206)
            else if (ii == 207)
            else if (ii == 208)
            else if (ii == 209)
            else if (ii == 210)
            else if (ii == 211)
            else if (ii == 212)
            else if (ii == 213)
            else if (ii == 214)
            else if (ii == 215)
            else if (ii == 216)
            else if (ii == 217)
            else if (ii == 218)
            else if (ii == 219)
            else if (ii == 220)
            else if (ii == 221)
            else if (ii == 222)
            else if (ii == 223)
            else if (ii == 224)
            else if (ii == 225)
            else if (ii == 226)
            else if (ii == 227)
            else if (ii == 228)
            else if (ii == 229)
            else if (ii == 230)
            else if (ii == 230)
            else if (ii == 231)
            else if (ii == 232)
            else if (ii == 233)
            else if (ii == 234)
            else if (ii == 235)
            else if (ii == 236)
            else if (ii == 249)
            else if (ii == 250)
            else if (ii == 251)
            else if (ii == 252)
            else if (ii == 253)
            else if (ii == 254)
            else if (ii == 255)
            else if (ii == 256)
            else if (ii == 257)
            else if (ii == 258)
            else if (ii == 259)
            else if (ii == 260)
            else if (ii == 261)
            else if (ii == 262)
            else if (ii == 263)
            else if (ii == 264)
            else if (ii == 265)
            else if (ii == 266)
            else if (ii == 267)
            else if (ii == 268)
            else if (ii == 269)
            else if (ii == 270)
            else if (ii == 271)
            else if (ii == 272)
            else if (ii == 273)
            else if (ii == 274)
            else if (ii == 275)
            else if (ii == 276)
            else if (ii == 277)
            else if (ii == 278)
            else if (ii == 279)
            else if (ii == 280)
            else if (ii == 281)
            else if (ii == 282)
            else if (ii == 283)
            else if (ii == 284)
            else if (ii == 285)
            else if (ii == 286)
            else if (ii == 287)
            else if (ii == 288)
            else if (ii == 289)
            else if (ii == 290)
            else if (ii == 291)
            else if (ii == 300)
            else if (ii == 301)
            else if (ii == 302)
            else if (ii == 303)
            else if (ii == 304)
            else if (ii == 305)
            else if (ii == 306)
            else if (ii == 307)
            else if (ii == 308)
            else if (ii == 309)
            else if (ii == 310)
            else if (ii == 311)
            else if (ii == 312)
            else if (ii == 313)
            else if (ii == 314)
            else if (ii == 315)
            else if (ii == 316)
            else if (ii == 317)
            else if (ii == 318)
            else if (ii == 319)
            else if (ii == 320)
            else if (ii == 321)
            else if (ii == 322)
            else if (ii == 323)
            else if (ii == 324)
            else if (ii == 325)
            else if (ii == 326)
            else if (ii == 327)
            else if (ii == 328)
            else if (ii == 329)
            else if (ii == 330)
            else if (ii == 331)
            else if (ii == 332)
            else if (ii == 333)
            else if (ii == 334)
            else if (ii == 335)
            else if (ii == 336)
            else if (ii == 337)
            else if (ii == 338)
            else if (ii == 339)
            else if (ii == 340)
            else if (ii == 341)
            else if (ii == 342)
            else if (ii == 343)
            else if (ii == 344)
            else if (ii == 345)
            else if (ii == 346)
            else if (ii == 347)
            else if (ii == 348)
            else if (ii == 349)
            else if (ii == 350)
            else if (ii == 351)
            else if (ii == 352)
            else if (ii == 353)
            else if (ii == 354)
            else if (ii == 355)
            else if (ii == 356)
            else if (ii == 357)
            else if (ii == 358)
            else if (ii == 359)
            else if (ii == 360)
            else if (ii == 361)
            else if (ii == 362)
            else if (ii == 363)
            else if (ii == 364)
            else if (ii == 365)
            else if (ii == 366)
            else if (ii == 367)
            else if (ii == 368)
            else if (ii == 369)
            else if (ii == 370)
            else if (ii == 371)
            else if (ii == 372)
            else if (ii == 373)
            else if (ii == 374)
            else if (ii == 375)
            else if (ii == 376)
            else if (ii == 377)
            else if (ii == 378)
            else if (ii == 379)
            else if (ii == 380)
            else if (ii == 381)
            else if (ii == 382)
            else if (ii == 383)
            else if (ii == 384)
            else if (ii == 385)
            else if (ii == 386)
            else if (ii == 387)
            else if (ii == 388)
            else if (ii == 389)
            else if (ii == 390)
            else if (ii == 391)
            else if (ii == 392)
            else if (ii == 393)
            else if (ii == 394)
            else if (ii == 395)
            else if (ii == 396)
            else if (ii == 397)
            else if (ii == 400)
            else if (ii == 401)
            else if (ii == 402)
            else if (ii == 403)
            else if (ii == 404)
            else if (ii == 405)
            else if (ii == 406)
            else if (ii == 407)
            else if (ii == 408)
            else if (ii == 444)
            else if (ii == 445)
            else if (ii == 446)
            else if (ii == 447)
            else if (ii == 448)
            else if (ii == 449)
            else if (ii == 450)
            else if (ii == 451)
            else if (ii == 452)
            else if (ii == 453)
            else if (ii == 454)
            else if (ii == 455)
            else if (ii == 456)
            else if (ii == 458)
            else if (ii == 477)
            else if (ii == 478)
            else if (ii == 479)
            else if (ii == 480)
            else if (ii == 481)
            else if (ii == 482)
            else if (ii == 483)
            else if (ii == 484)
            else if (ii == 485)
            else if (ii == 486)
            else if (ii == 487)
            else if (ii == 488)
            else if (ii == 489)
            else if (ii == 490)
            else if (ii == 491)
            else if (ii == 492)
            else if (ii == 493)
            else if (ii == 494)
            else if (ii == 495)
            else if (ii == 496)
            else if (ii == 497)
            else if (ii == 545)
            else if (ii == 546)
            else if (ii == 547)
            else if (ii == 548)
            else if (ii == 549)
            else if (ii == 576)
            else if (ii == 577)
            else if (ii == 578)
            else if (ii == 579)
            else if (ii == 580)
            else if (ii == 581)
            else if (ii == 582)
            else if (ii == 583)
            else if (ii == 584)
            else if (ii == 585)
            else if (ii == 586)
            else if (ii == 587)
            else if (ii == 588)
            else if (ii == 589)
            else if (ii == 590)
            else if (ii == 591)
            else if (ii == 592)
            else if (ii == 593)
            else if (ii == 594)
            else if (ii == 595)
            else if (ii == 596)
            else if (ii == 597)
            else if (ii == 598)
            else if (ii == 599)
            else if (ii == 600)
            else if (ii == 601)
            else if (ii == 602)
            else if (ii == 603)
            else if (ii == 604)
            else if (ii == 605)
            else if (ii == 606)
            else if (ii == 607)
            else if (ii == 608)
            else if (ii == 609)
            else if (ii == 610)
            else if (ii == 611)
            else if (ii == 612)
            else if (ii == 613)
            else if (ii == 614)
            else if (ii == 615)
            else if (ii == 616)
            else if (ii == 617)
            else if (ii == 618)
            else if (ii == 619)
            else if (ii == 620)
            else if (ii == 621)
            else if (ii == 622)
            else if (ii == 623)
            else if (ii == 624)
            else if (ii == 625)
            else if (ii == 626)
            else if (ii == 627)
            else if (ii == 628)
            else if (ii == 629)
            else if (ii == 630)
            else if (ii == 631)
            else if (ii == 632)
            else if (ii == 633)
            else if (ii == 634)
            else if (ii == 635)
            else if (ii == 636)
            else if (ii == 637)
            else if (ii == 638)
            else if (ii == 639)
            else if (ii == 640)
            else if (ii == 641)
            else if (ii == 642)
            else if (ii == 643)
            else if (ii == 644)
            else if (ii == 645)
            else if (ii == 646)
            else if (ii == 647)
            else if (ii == 648)
            else if (ii == 649)
            else if (ii == 650)
            else if (ii == 651)
            else if (ii == 652)
            else if (ii == 653)
            else if (ii == 654)
            else if (ii == 655)
            else if (ii == 656)
            else if (ii == 657)
            else if (ii == 658)
            else if (ii == 659)
            else if (ii == 660)
            else if (ii == 661)
            else if (ii == 662)
            else if (ii == 663)
            else if (ii == 664)
            else if (ii == 665)
            else if (ii == 666)
            else if (ii == 667)
            else if (ii == 668)
            else if (ii == 669)
            else if (ii == 670)
            else if (ii == 671)
            else if (ii == 672)
            else if (ii == 673)
            else if (ii == 674)
            else if (ii == 675)
            else if (ii == 676)
            else if (ii == 677)
            else if (ii == 678)
            else if (ii == 679)
            else if (ii == 680)
            else if (ii == 681)
            else if (ii == 682)
            else if (ii == 683)
            else if (ii == 684)
            else if (ii == 685)
            else if (ii == 686)
            else if (ii == 687)
            else if (ii == 688)
            else if (ii == 689)
            else if (ii == 690)
            else if (ii == 691)
            else if (ii == 692)
            else if (ii == 693)
            else if (ii == 694)
            else if (ii == 695)
            else if (ii == 696)
            else if (ii == 697)
            else if (ii == 698)
            else if (ii == 699)
            else if (item.Name.DefaultText != "")
                else if (ii < 75)
                else if (ii < 100)
                else if (ii < 150)
                else if (ii < 200)
                    else if (ii > 350)
                    else if (ii >= 477)
                else if (ii < 9)
            else if (item.ItemStates.Contains<BerryState>() || item.ItemStates.Contains<SeedState>() || item.ItemStates.Contains<HerbState>())
            else if (item.ItemStates.Contains<GummiState>())
            else if (item.ItemStates.Contains<DrinkState>())
            else if (item.ItemStates.Contains<WandState>())
            else if (item.ItemStates.Contains<OrbState>())
            else if (item.UsageType == ItemData.UseType.Learn || item.ItemStates.Contains<MachineState>())
            else if (item.ItemStates.Contains<UtilityState>())
            else if (item.SortCategory == 10)
        private static string ShiftNameWords(string name)
        private static string ReverseWords(string name)
        public static void FillTMData(ItemData item, string moveIndex)
        public static void AddExclItemData(bool translate)
                    else if ((ii - 700) % 4 == 1)
                    else if ((ii - 700) % 4 == 2)
                else if (ii == 701)
                else if (ii == 702)
                else if (ii == 703)
                else if (ii == 704)
                else if (ii == 705)
                else if (ii == 706)
                else if (ii == 707)
                else if (ii == 708)
                else if (ii == 709)
                else if (ii == 710)
                else if (ii == 711)
                else if (ii == 712)
                else if (ii == 713)
                else if (ii == 714)
                else if (ii == 715)
                else if (ii == 716)
                else if (ii == 717)
                else if (ii == 718)
                else if (ii == 719)
                else if (ii == 720)
                else if (ii == 721)
                else if (ii == 722)
                else if (ii == 723)
                else if (ii == 724)
                else if (ii == 725)
                else if (ii == 726)
                else if (ii == 727)
                else if (ii == 728)
                else if (ii == 729)
                else if (ii == 730)
                else if (ii == 731)
                else if (ii == 732)
                else if (ii == 733)
                else if (ii == 734)
                else if (ii == 735)
                else if (ii == 736)
                else if (ii == 737)
                else if (ii == 738)
                else if (ii == 739)
                else if (ii == 740)
                else if (ii == 741)
                else if (ii == 742)
                else if (ii == 743)
                else if (ii == 744)
                else if (ii == 745)
                else if (ii == 746)
                else if (ii == 747)
                else if (ii == 748)
                else if (ii == 749)
                else if (ii == 750)
                else if (ii == 751)
                else if (ii == 752)
                else if (ii == 753)
                else if (ii == 754)
                else if (ii == 755)
                else if (ii == 756)
                else if (ii == 757)
                else if (ii == 758)
                else if (ii == 759)
                else if (ii == 760)
                else if (ii == 761)
                else if (ii == 762)
                else if (ii == 763)
                else if (ii == 764)
                else if (ii == 765)
                else if (ii == 766)
                else if (ii == 767)
                else if (ii == 768)
                else if (ii == 769)
                else if (ii == 770)
                else if (ii == 771)
                else if (ii == 804)
                else if (ii == 805)
                else if (ii == 806)
                else if (ii == 807)
                else if (ii == 808)
                else if (ii == 809)
                else if (ii == 810)
                else if (ii == 811)
                else if (ii == 812)
                else if (ii == 813)
                else if (ii == 814)
                else if (ii == 815)
                else if (ii == 816)
                else if (ii == 817)
                else if (ii == 818)
                else if (ii == 819)
                else if (ii == 820)
                else if (ii == 821)
                else if (ii == 822)
                else if (ii == 823)
                else if (ii == 824)
                else if (ii == 825)
                else if (ii == 826)
                else if (ii == 827)
                else if (ii == 828)
                else if (ii == 829)
                else if (ii == 830)
                else if (ii == 831)
                else if (ii == 832)
                else if (ii == 833)
                else if (ii == 834)
                else if (ii == 835)
                else if (ii == 836)
                else if (ii == 837)
                else if (ii == 838)
                else if (ii == 839)
                else if (ii == 840)
                else if (ii == 841)
                else if (ii == 842)
                else if (ii == 843)
                else if (ii == 844)
                else if (ii == 845)
                else if (ii == 846)
                else if (ii == 847)
                else if (ii == 848)
                else if (ii == 849)
                else if (ii == 850)
                else if (ii == 851)
                else if (ii == 852)
                else if (ii == 853)
                else if (ii == 854)
                else if (ii == 855)
                else if (ii == 856)
                else if (ii == 857)
                else if (ii == 858)
                else if (ii == 859)
                else if (ii == 860)
                else if (ii == 861)
                else if (ii == 862)
                else if (ii == 863)
                else if (ii == 864)
                else if (ii == 865)
                else if (ii == 866)
                else if (ii == 867)
                else if (ii == 868)
                else if (ii == 869)
                else if (ii == 870)
                else if (ii == 871)
                else if (ii == 872)
                else if (ii == 873)
                else if (ii == 874)
                else if (ii == 875)
                else if (ii == 876)
                else if (ii == 877)
                else if (ii == 878)
                else if (ii == 879)
                else if (ii == 880)
                else if (ii == 881)
                else if (ii == 882)
                else if (ii == 883)
                else if (ii == 884)
                else if (ii == 885)
                else if (ii == 886)
                else if (ii == 887)
                else if (ii == 888)
                else if (ii == 889)
                else if (ii == 890)
                else if (ii == 891)
                else if (ii == 892)
                else if (ii == 893)
                else if (ii == 894)
                else if (item.Name.DefaultText != "")
```

### DataGenerator/Data/MonsterInfo.cs
- Summary: Model | [database, filesystem]

*Code excerpt*

```
namespace DataGenerator.Data
    public static class MonsterInfo
        public enum DexColor
        public enum BodyShape
        static Dictionary<int, string> langIDs;
        static Dictionary<int, int> langCols;
        static int[] existing = { 1, 3, 5, 6, 7, 8, 9 };
        static int[] straggler = { 11 };
        static int[] added = { 4, 12 };
        public static string MONSTER_PATH { get => GenPath.DATA_GEN_PATH + "Monster/"; }
        static string TL_FILE { get => MONSTER_PATH + "pokedex.9.sqlite"; }
        static List<string> monsterKeys;
        public static void AddMonsterData()
        public static void CreateDex()
        public static void AddMinMonsterData()
        public static void ClearCurrentConsoleLine()
        public static Dictionary<string, bool> GetReleaseChecklist()
        public static Dictionary<string, List<byte>> GetPersonalityChecklist()
        public static void WritePersonalityChecklist(Dictionary<string, List<byte>> pairs, MonsterData[] totalEntries)
        public static MonsterData LoadZero()
        public static string LoadDexAssetName(SQLiteConnection m_dbTLConnection, int index)
        public static MonsterData LoadDex(SQLiteConnection m_dbTLConnection, int index)
                    else if (read == 0)
                    else if (read == 1)
                        else if (evoMethod == 1)
                            else if (CheckEvoConditions(reader, "min_level", "gender_id"))
                            else if (CheckEvoConditions(reader, "location_id"))
                                else if (Convert.ToInt32(location) == 8 || Convert.ToInt32(location) == 375 || Convert.ToInt32(location) == 650)
                                else if (Convert.ToInt32(location) == 48 || Convert.ToInt32(location) == 380 || Convert.ToInt32(location) == 640)
                            else if (CheckEvoConditions(reader, "min_happiness"))
                            else if (CheckEvoConditions(reader, "min_level", "time_of_day"))
                            else if (CheckEvoConditions(reader, "min_happiness", "time_of_day"))
                            else if (CheckEvoConditions(reader, "held_item_id", "time_of_day"))
                            else if (CheckEvoConditions(reader, "known_move_id"))
                            else if (CheckEvoConditions(reader, "min_affection", "known_move_type_id"))
                            else if (CheckEvoConditions(reader, "min_beauty"))
                            else if (CheckEvoConditions(reader, "min_level", "relative_physical_stats"))
                            else if (CheckEvoConditions(reader, "party_species_id"))
                            else if (CheckEvoConditions(reader, "min_level", "party_type_id"))
                            else if (CheckEvoConditions(reader, "min_level", "needs_overworld_rain"))
                            else if (CheckEvoConditions(reader, "min_level", "turn_upside_down"))
                        else if (evoMethod == 2)
                            else if (CheckEvoConditions(reader, "held_item_id"))
                            else if (CheckEvoConditions(reader, "trade_species_id"))
                        else if (evoMethod == 3)
                            else if (CheckEvoConditions(reader, "evolution_item_id", "gender_id"))
                        else if (read == 3)
                        else if (read == 4)
                    else if (index == 194)
                    else if (index == 964)
                    else if (index == 999)
        public static MonsterFormData LoadForme(SQLiteConnection m_dbTLConnection, int version, int index, int dexId, int formId, LocalText dexName)
                    else if (slot == 2)
                    else if (slot == 2)
                    else if (slot == 3)
                    else if (slot == 2)
                    else if (slot == 3)
                    else if (slot == 4)
                    else if (slot == 5)
                    else if (slot == 6)
        public static bool CheckEvoConditions(SQLiteDataReader reader, params string[] args)
        public static bool CheckEvoCondition(SQLiteDataReader reader, string col, bool intCheck, params string[] args)
        public static string MapItem(int itemNum)
        public static Gender MapGender(int gender)
        public static DexColor MapColorStyle(int color)
        public static BodyShape MapBodyStyle(int body)
        public static GrowthInfo.GrowthGroup MapGrowthGroup(int growth)
        public static SkillGroupInfo.EggGroup MapEggGroup(int group)
        public static BattleData.SkillCategory MapCategory(int category)
        public static string MapElement(int element)
        public enum EvoPosition
        public static void InsertLevelSkill(List<LevelUpSkill> skills, LevelUpSkill newSkill)
        public static void MapJoinRateCount(int dexIndex, MonsterData[] totalEntries, Dictionary<int, EvoPosition> evoStatus, Dictionary<EvoPosition, List<int>> evoBuckets)
        public static int MapJoinRate(Dictionary<int, EvoPosition> evoStatus, int dexIndex, int origRate)
        public static int MapJoinRateOld(Dictionary<int, EvoPosition> evoStatus, int dexIndex, int origRate)
        private static decimal mapPercentile(List<int> sortedList, int val)
        public static void MapFriendshipEvo(int preSpecies, MonsterData[] totalEntries)
        public static void MapFormEvo(int prevoSpecies, MonsterData[] totalEntries)
        private static void transferSkills(List<LearnableSkill> source, List<LearnableSkill> dest)
        public static void PropagateSkills(int evoSpecies, MonsterData[] totalEntries)
        public static int GetGenBoundary(int index)
            else if (index < 251)
            else if (index < 386)
            else if (index < 493)
            else if (index < 649)
            else if (index < 721)
            else if (index < 808)
            else if (index < 905)
        private static int genVersion(int version)
            else if (version < 20)
            else if (version < 25)
        private static bool hasFormeGraphics(int species, int form)
        private static string getAssetName(string fileName)
        public static int compareOldNew(string oldStr, string newStr)
        public static string getTLStr(SQLiteConnection m_dbConnection, string sql, int langNum, string nameCol)
        public static void assignRowElements(string[] nameRow, int ii, SQLiteConnection m_dbTLConnection, string newSql, string nameCol)
        public static void assignRowElements(string[] nameRow, int ii, SQLiteConnection m_dbConnection, SQLiteConnection m_dbTLConnection, string oldSql, string newSql, string nameCol)
            else if (cmpOldNew == -1)
        public static string SingleSpace(string inStr)
        public static void CreateMoveCodes()
        public static void CreateMoves()
        public static void CreateAbilityCodes()
        public static void CreateAbilities()
        public static void CreateItems()
        private delegate IEnumerable<string> IterSkills(MonsterFormData form);
        private static IEnumerable<string> IterLevel(MonsterFormData form)
        private static IEnumerable<string> IterEgg(MonsterFormData form)
        private static IEnumerable<string> IterTutor(MonsterFormData form)
        private static MonsterID getFinalEvo(Dictionary<MonsterID, MonsterID> evoTree, MonsterID monId)
        private static string chooseTeacherString(Dictionary<string, List<MonsterID>> teachers, string move)
        private static string ChooseTeacher(Dictionary<string, List<MonsterID>> levelTeachers, Dictionary<string, List<MonsterID>> eggTeachers, Dictionary<string, List<MonsterID>> tutorTeachers, string move)
        private static void updateSkillList(MonsterData[] totalEntries, Dictionary<string, int> dexToId, Dictionary<MonsterID, MonsterID> evoTree, HashSet<string> tm_skills,
        private static int CompareMonEntries((int familyIndex, string family, int index, MonsterID key, string name, string mechanics, string dungeons, bool sprite, bool diff) key1, (int familyIndex, string family, int index, MonsterID key, string name, string mechanics, string dungeons, bool sprite, bool diff) key2)
        public static void CreateContentLists()
                    else if (encounterDict.ContainsKey(key))
        private static bool intrinsicUnfinished(string intrinsic)
        private static string getMissingMechanics(MonsterID key)
        private static void populateRecruitableEncounters(Dictionary<MonsterID, string> encounterDict)
        public static void CreateLearnables(MonsterData[] totalEntries)
                    else if (skillData.BaseCharges < 20)
                    else if (skillData.BaseCharges < 23)
        private static string getBasePrevo(MonsterData[] mons, Dictionary<string, int> filenames, int id)
        private static void ListAllIncompletes(MonsterData[] mons)
```

### DataGenerator/Data/AutoItemInfo.cs
- Summary: Model | [filesystem]

*Code excerpt*

```
namespace DataGenerator.Data
    public enum ExclusiveItemEffect
    public class AutoItemInfo
        private static Dictionary<string, Dictionary<string, string>> stringsAll;
        private static Dictionary<string, LocalText> specialRows;
        private static Dictionary<string, LocalText> specificItemRows;
        private static Dictionary<string, LocalText> itemTypeRows;
        private static Dictionary<string, LocalText> itemEffectRows;
        public static void InitStringsAll()
        public static LocalText GetLocalExpression(ExclusiveItemType type, bool translate)
        public static void CreateContentLists()
                            else if (jj < 4)
                    else if (evoTree.Count == 3)
                    else if (evoTree.Count == 2)
                    else if (evoTree.Count == 1)
        public static List<string[]> LoadItemRows(string path)
        public static void WriteExclusiveItems(int init_idx, bool translate)
                    else if (family_idx == prev_family)
                        else if (item.Name.DefaultText != "" && enabled && familyEnabled)
                    else if (tradeables[0][11] == "*")
                        else if (tradeables.Count == 5)
                        else if (tradeables.Count == 6)
                    else if (tradeables[0][11] == "@")
                        else if (tradeables.Count == 6)
                    else if (tradeables[0][11] == "/")
                        else if (tradeables.Count == 7)
        private static void addSpecificTradeable(List<(string, string[])> specific_tradeables, string family_name, char result, params char[] trades)
        private static string getAssetName(string familyName, int idx)
        public static void FillExclusiveEffects(string itemID, ItemData item, List<LocalText> localArgs, bool includeEffects, ExclusiveItemEffect type, object[] args, bool translate)
                        else if (stat == Stat.MAtk)
                        else if (stat == Stat.Defense)
                        else if (stat == Stat.MDef)
            else if (type == ExclusiveItemEffect.TypeSpeedBoost)
            else if (type == ExclusiveItemEffect.TypeGroupWeaknessReduce)
            else if (type == ExclusiveItemEffect.TypeBulldozer)
            else if (type == ExclusiveItemEffect.SuperCrit)
            else if (type == ExclusiveItemEffect.NVECrit)
            else if (type == ExclusiveItemEffect.GapProber)
            else if (type == ExclusiveItemEffect.PassThroughAttacker)
            else if (type == ExclusiveItemEffect.Nontraitor)
            else if (type == ExclusiveItemEffect.WaterTerrain)
            else if (type == ExclusiveItemEffect.LavaTerrain)
            else if (type == ExclusiveItemEffect.AllTerrain)
            else if (type == ExclusiveItemEffect.Wallbreaker)
            else if (type == ExclusiveItemEffect.GapFiller)
            else if (type == ExclusiveItemEffect.PPBoost)
            else if (type == ExclusiveItemEffect.PPSaver)
            else if (type == ExclusiveItemEffect.DeepBreather)
            else if (type == ExclusiveItemEffect.PracticeSwinger)
            else if (type == ExclusiveItemEffect.MisfortuneMirror)
            else if (type == ExclusiveItemEffect.CounterBasher)
            else if (type == ExclusiveItemEffect.Gratitude)
            else if (type == ExclusiveItemEffect.DoubleAttacker)
            else if (type == ExclusiveItemEffect.DoubleDash)
            else if (type == ExclusiveItemEffect.StatusSplash)
            else if (type == ExclusiveItemEffect.MasterHurler)
            else if (type == ExclusiveItemEffect.AllyReviver)
            else if (type == ExclusiveItemEffect.AllyReviverBattle)
            else if (type == ExclusiveItemEffect.PressurePlus)
            else if (type == ExclusiveItemEffect.StatusOnAttack)
            else if (type == ExclusiveItemEffect.DevolveOnAttack)
            else if (type == ExclusiveItemEffect.KnockbackOnAttack)
            else if (type == ExclusiveItemEffect.ThrowOnAttack)
            else if (type == ExclusiveItemEffect.SureHitAttacker)
            else if (type == ExclusiveItemEffect.SpecialAttacker)
            else if (type == ExclusiveItemEffect.TypeBecomesCategory)
                    else if (category == BattleData.SkillCategory.Magical)
            else if (type == ExclusiveItemEffect.StatusOnCategoryHit)
            else if (type == ExclusiveItemEffect.ChanceStatusOnCategoryHit)
            else if (type == ExclusiveItemEffect.StatusOnTypeHit)
            else if (type == ExclusiveItemEffect.ChanceStatusOnTypeHit)
            else if (type == ExclusiveItemEffect.ChanceStatOnTypeHit)
            else if (type == ExclusiveItemEffect.StatusOnCategoryUse)
            else if (type == ExclusiveItemEffect.StatOnCategoryUse)
            else if (type == ExclusiveItemEffect.MapStatusOnCategoryUse)
            else if (type == ExclusiveItemEffect.StatusImmune)
            else if (type == ExclusiveItemEffect.StatDropImmune)
            else if (type == ExclusiveItemEffect.SleepWalker)
            else if (type == ExclusiveItemEffect.ChargeWalker)
            else if (type == ExclusiveItemEffect.HitAndRun)
            else if (type == ExclusiveItemEffect.StairSensor)
            else if (type == ExclusiveItemEffect.AcuteSniffer)
            else if (type == ExclusiveItemEffect.MapSurveyor)
            else if (type == ExclusiveItemEffect.XRay)
            else if (type == ExclusiveItemEffect.WeaknessPayback)
            else if (type == ExclusiveItemEffect.WeaknessReduce)
            else if (type == ExclusiveItemEffect.WarpPayback)
            else if (type == ExclusiveItemEffect.LungeAttack)
            else if (type == ExclusiveItemEffect.ProjectileAttack)
            else if (type == ExclusiveItemEffect.WideAttack)
            else if (type == ExclusiveItemEffect.ExplosiveAttack)
            else if (type == ExclusiveItemEffect.TrapBuster)
            else if (type == ExclusiveItemEffect.ExplosionGuard)
            else if (type == ExclusiveItemEffect.WandMaster)
            else if (type == ExclusiveItemEffect.WandSpread)
            else if (type == ExclusiveItemEffect.MultiRayShot)
            else if (type == ExclusiveItemEffect.RoyalVeil)
            else if (type == ExclusiveItemEffect.Celebrate)
            else if (type == ExclusiveItemEffect.Absorption)
            else if (type == ExclusiveItemEffect.ExcessiveForce)
            else if (type == ExclusiveItemEffect.CelebrateCure)
            else if (type == ExclusiveItemEffect.CelebrateStatus)
            else if (type == ExclusiveItemEffect.Anchor)
            else if (type == ExclusiveItemEffect.BarrageGuard)
            else if (type == ExclusiveItemEffect.BetterOdds)
            else if (type == ExclusiveItemEffect.ClutchPerformer)
            else if (type == ExclusiveItemEffect.DistanceDodge)
            else if (type == ExclusiveItemEffect.CloseDodge)
            else if (type == ExclusiveItemEffect.WeaknessDodge)
            else if (type == ExclusiveItemEffect.SweetDreams)
            else if (type == ExclusiveItemEffect.FastHealer)
            else if (type == ExclusiveItemEffect.SelfCurer)
            else if (type == ExclusiveItemEffect.StatusMirror)
            else if (type == ExclusiveItemEffect.StatMirror)
            else if (type == ExclusiveItemEffect.ErraticAttacker)
            else if (type == ExclusiveItemEffect.ErraticDefender)
            else if (type == ExclusiveItemEffect.FastFriend)
            else if (type == ExclusiveItemEffect.CoinWatcher)
            else if (type == ExclusiveItemEffect.HiddenStairFinder)
            else if (type == ExclusiveItemEffect.ChestFinder)
            else if (type == ExclusiveItemEffect.ShopFinder)
            else if (type == ExclusiveItemEffect.SecondSTAB)
            else if (type == ExclusiveItemEffect.TypedAttack)
            else if (type == ExclusiveItemEffect.WeatherProtection)
            else if (type == ExclusiveItemEffect.RemoveAbilityAttack)
            else if (type == ExclusiveItemEffect.CheekPouch)
            else if (type == ExclusiveItemEffect.HealInWater)
            else if (type == ExclusiveItemEffect.HealInLava)
            else if (type == ExclusiveItemEffect.HealOnNewFloor)
            else if (type == ExclusiveItemEffect.EndureCategory)
            else if (type == ExclusiveItemEffect.EndureType)
            else if (type == ExclusiveItemEffect.SpikeDropper)
            else if (type == ExclusiveItemEffect.NoStatusInWeather)
            else if (type == ExclusiveItemEffect.AttackRangeInWeather)
            else if (type == ExclusiveItemEffect.DeepBreatherPlus)
            else if (type == ExclusiveItemEffect.MetronomePlus)
            else if (type == ExclusiveItemEffect.TypeBodyguard)
            else if (type == ExclusiveItemEffect.HeartFinder)
        public static string FillExclusiveTestData(ItemData item, string sprite, ExclusiveItemEffect effect, object[] effectArgs, bool translate)
        public static void FillSpecificExclusiveData(string item_idx, ItemData item, string sprite, string name, ExclusiveItemType type, ExclusiveItemEffect effect, object[] effectArgs, string dexFamily, bool translate)
        public static bool FindFullFamily(List<string> dexNums, string firstStage)
        public static bool FindEvos(List<string> dexNums, MonsterData data)
        public static void FillExclusiveData(string item_idx, ItemData item, string sprite, string name, ExclusiveItemType type, ExclusiveItemEffect effect, object[] effectArgs, string primaryDexNum, List<string> dexNums, bool translate, bool family)
        public static void FillExclusiveTypeData(string item_idx, ItemData item, string name, ExclusiveItemEffect effect, object[] effectArgs, string element, bool translate)
        public static LocalText GetExclusiveDescription(bool family, bool translate)
        public static LocalText GetExclusiveTypeDescription(bool translate)
        public static LocalText BuildLocalTextList(List<LocalText> localTexts, bool translate)
        public static LocalText ToLocalText<T>(T value, LocalText parent, bool translate) where T : Enum
        private static string ToCulture<T>(T value, string code) where T : Enum
        private static string BuildList(string[] input, string code)
```

### DataGenerator/Data/IntrinsicInfo.cs
- Summary: Model | [database, state_mutation]

*Code excerpt*

```
namespace DataGenerator.Data
    public static class IntrinsicInfo
        public const int MAX_INTRINSICS = 299;
        public static void AddIntrinsicData()
        public static void AddMinIntrinsicData()
        public static (string, IntrinsicData) GetIntrinsicData(int ii)
            else if (ii == 1)
            else if (ii == 2)
            else if (ii == 3)
            else if (ii == 4)
            else if (ii == 5)
            else if (ii == 6)
            else if (ii == 7)
            else if (ii == 8)
            else if (ii == 9)
            else if (ii == 10)
            else if (ii == 11)
            else if (ii == 12)
            else if (ii == 13)
            else if (ii == 14)
            else if (ii == 15)
            else if (ii == 16)
            else if (ii == 17)
            else if (ii == 18)
            else if (ii == 19)
            else if (ii == 20)
            else if (ii == 21)
            else if (ii == 22)
            else if (ii == 23)
            else if (ii == 24)
            else if (ii == 25)
            else if (ii == 26)
            else if (ii == 27)
            else if (ii == 28)
            else if (ii == 29)
            else if (ii == 30)
            else if (ii == 31)
            else if (ii == 32)
            else if (ii == 33)
            else if (ii == 34)
            else if (ii == 35)
            else if (ii == 36)
            else if (ii == 37)
            else if (ii == 38)
            else if (ii == 39)
            else if (ii == 40)
            else if (ii == 41)
            else if (ii == 42)
            else if (ii == 43)
            else if (ii == 44)
            else if (ii == 45)
            else if (ii == 46)
            else if (ii == 47)
            else if (ii == 48)
            else if (ii == 49)
            else if (ii == 50)
            else if (ii == 51)
            else if (ii == 52)
            else if (ii == 53)
            else if (ii == 54)
            else if (ii == 55)
            else if (ii == 56)
            else if (ii == 57)
            else if (ii == 58)
            else if (ii == 59)
            else if (ii == 60)
            else if (ii == 61)
            else if (ii == 62)
            else if (ii == 63)
            else if (ii == 64)
            else if (ii == 65)
            else if (ii == 66)
            else if (ii == 67)
            else if (ii == 68)
            else if (ii == 69)
            else if (ii == 70)
            else if (ii == 71)
            else if (ii == 72)
            else if (ii == 73)
            else if (ii == 74)
            else if (ii == 75)
            else if (ii == 76)
            else if (ii == 77)
            else if (ii == 78)
            else if (ii == 79)
            else if (ii == 80)
            else if (ii == 81)
            else if (ii == 82)
            else if (ii == 83)
            else if (ii == 84)
            else if (ii == 85)
            else if (ii == 86)
            else if (ii == 87)
            else if (ii == 88)
            else if (ii == 89)
            else if (ii == 90)
            else if (ii == 91)
            else if (ii == 92)
            else if (ii == 93)
            else if (ii == 94)
            else if (ii == 95)
            else if (ii == 96)
            else if (ii == 97)
            else if (ii == 98)
            else if (ii == 99)
            else if (ii == 100)
            else if (ii == 101)
            else if (ii == 102)
            else if (ii == 103)
            else if (ii == 104)
            else if (ii == 105)
            else if (ii == 106)
            else if (ii == 107)
            else if (ii == 108)
            else if (ii == 109)
            else if (ii == 110)
            else if (ii == 111)
            else if (ii == 112)
            else if (ii == 113)
            else if (ii == 114)
            else if (ii == 115)
            else if (ii == 116)
            else if (ii == 117)
            else if (ii == 118)
            else if (ii == 119)
            else if (ii == 120)
            else if (ii == 121)
            else if (ii == 122)
            else if (ii == 123)
            else if (ii == 124)
            else if (ii == 125)
            else if (ii == 126)
            else if (ii == 127)
            else if (ii == 128)
            else if (ii == 129)
            else if (ii == 130)
            else if (ii == 131)
            else if (ii == 132)
            else if (ii == 133)
            else if (ii == 134)
            else if (ii == 135)
            else if (ii == 136)
            else if (ii == 137)
            else if (ii == 138)
            else if (ii == 139)
            else if (ii == 140)
            else if (ii == 141)
            else if (ii == 142)
            else if (ii == 143)
            else if (ii == 144)
            else if (ii == 145)
            else if (ii == 146)
            else if (ii == 147)
            else if (ii == 148)
            else if (ii == 149)
            else if (ii == 150)
            else if (ii == 151)
            else if (ii == 152)
            else if (ii == 153)
            else if (ii == 154)
            else if (ii == 155)
            else if (ii == 156)
            else if (ii == 157)
            else if (ii == 158)
            else if (ii == 159)
            else if (ii == 160)
            else if (ii == 161)
            else if (ii == 162)
            else if (ii == 163)
            else if (ii == 164)
            else if (ii == 165)
            else if (ii == 166)
            else if (ii == 167)
            else if (ii == 168)
            else if (ii == 169)
            else if (ii == 170)
            else if (ii == 171)
            else if (ii == 172)
            else if (ii == 173)
            else if (ii == 174)
            else if (ii == 175)
            else if (ii == 176)
            else if (ii == 177)
            else if (ii == 178)
            else if (ii == 179)
            else if (ii == 180)
            else if (ii == 181)
            else if (ii == 182)
            else if (ii == 183)
            else if (ii == 184)
            else if (ii == 185)
            else if (ii == 186)
            else if (ii == 187)
            else if (ii == 188)
            else if (ii == 189)
            else if (ii == 190)
            else if (ii == 191)
            else if (ii == 192)
            else if (ii == 193)
            else if (ii == 194)
            else if (ii == 195)
            else if (ii == 196)
            else if (ii == 197)
            else if (ii == 198)
            else if (ii == 199)
            else if (ii == 200)
            else if (ii == 201)
            else if (ii == 202)
            else if (ii == 203)
            else if (ii == 204)
            else if (ii == 205)
            else if (ii == 206)
            else if (ii == 207)
            else if (ii == 208)
            else if (ii == 209)
            else if (ii == 210)
            else if (ii == 211)
            else if (ii == 212)
            else if (ii == 213)
            else if (ii == 214)
            else if (ii == 215)
            else if (ii == 216)
            else if (ii == 217)
            else if (ii == 218)
            else if (ii == 219)
            else if (ii == 220)
            else if (ii == 221)
            else if (ii == 222)
            else if (ii == 223)
            else if (ii == 224)
            else if (ii == 225)
            else if (ii == 226)
            else if (ii == 227)
            else if (ii == 228)
            else if (ii == 229)
            else if (ii == 230)
            else if (ii == 231)
            else if (ii == 232)
            else if (ii == 233)
            else if (ii == 234)
            else if (ii == 235)
            else if (ii == 236)
            else if (ii == 237)
            else if (ii == 238)
            else if (ii == 239)
            else if (ii == 240)
            else if (ii == 241)
            else if (ii == 242)
            else if (ii == 243)
            else if (ii == 244)
            else if (ii == 245)
            else if (ii == 246)
            else if (ii == 247)
            else if (ii == 248)
            else if (ii == 249)
            else if (ii == 250)
            else if (ii == 251)
            else if (ii == 252)
            else if (ii == 253)
            else if (ii == 254)
            else if (ii == 255)
            else if (ii == 256)
            else if (ii == 257)
            else if (ii == 258)
            else if (ii == 259)
            else if (ii == 260)
            else if (ii == 261)
            else if (ii == 262)
            else if (ii == 263)
            else if (ii == 264)
            else if (ii == 265)
            else if (ii == 266)
            else if (ii == 267)
            else if (ii == 268)
            else if (ii == 269)
            else if (ii == 270)
            else if (ii == 271)
            else if (ii == 272)
            else if (ii == 273)
            else if (ii == 274)
            else if (ii == 275)
            else if (ii == 276)
            else if (ii == 277)
            else if (ii == 278)
            else if (ii == 279)
            else if (ii == 280)
            else if (ii == 281)
            else if (ii == 282)
            else if (ii == 283)
            else if (ii == 284)
            else if (ii == 285)
            else if (ii == 286)
            else if (ii == 287)
            else if (ii == 288)
            else if (ii == 289)
            else if (ii == 290)
            else if (ii == 291)
            else if (ii == 292)
            else if (ii == 293)
            else if (ii == 294)
            else if (ii == 295)
            else if (ii == 296)
            else if (ii == 297)
            else if (ii == 298)
            else if (ability.Name.DefaultText != "")
```

### DataGenerator/Data/SkillGroupInfo.cs
- Summary: Utility

*Code excerpt*

```
namespace DataGenerator.Data
    public static class SkillGroupInfo
        public enum EggGroup
        public const int MAX_GROUPS = 15;
        public static void AddSkillGroupData()
        public static void AddMinSkillGroupData()
```

### DataGenerator/Data/GrowthInfo.cs
- Summary: Utility

*Code excerpt*

```
namespace DataGenerator.Data
    public static class GrowthInfo
        public enum GrowthGroup
        static int[,] EXP_CURVES = { { 0, 0, 0, 0, 0, 0 },
        public const int MAX_GROUPS = 6;
        public static void AddGrowthGroupData()
        public static void AddMinGrowthGroupData()
```

### DataGenerator/Data/TileInfo.cs
- Summary: Model | [filesystem]

*Code excerpt*

```
namespace DataGenerator.Data
    public static class TileInfo
        public const int MAX_TILES = 80;
        public static void AddTileData()
        public static void AddMinTileData()
        public static (string, TileData) GetTileData(int ii)
            else if (ii == 1)
            else if (ii == 2)
            else if (ii == 3)
            else if (ii == 4)
            else if (ii == 5)
            else if (ii == 6)
            else if (ii == 7)
            else if (ii == 8)
            else if (ii == 9)
            else if (ii == 10)
            else if (ii == 11)
            else if (ii == 12)
            else if (ii == 13)
            else if (ii == 14)
            else if (ii == 15)
            else if (ii == 16)
            else if (ii == 17)
            else if (ii == 18)
            else if (ii == 19)
            else if (ii == 20)
            else if (ii == 21)
            else if (ii == 22)
            else if (ii == 23)
            else if (ii == 24)
            else if (ii == 25)
            else if (ii == 26)
            else if (ii == 27)
            else if (ii == 28)
            else if (ii == 29)
            else if (ii == 30)
            else if (ii == 31)
            else if (ii == 32)
            else if (ii == 33)
            else if (ii == 34)
            else if (ii == 35)
            else if (ii == 36)
            else if (ii == 37)
            else if (ii == 38)
            else if (ii == 39)
            else if (ii == 40)
            else if (ii == 41)
            else if (ii == 42)
            else if (ii == 43)
            else if (ii == 44)
            else if (ii == 45)
            else if (ii == 46)
            else if (ii == 47)
            else if (ii == 48)
            else if (ii == 49)
            else if (ii == 50)
            else if (ii == 51)
            else if (ii == 52)
            else if (ii == 53)
            else if (ii == 54)
            else if (ii == 55)
            else if (ii == 56)
            else if (ii == 57)
            else if (tile.Name.DefaultText != "")
        public const int MAX_TERRAIN = 9;
        public static void AddTerrainData()
        public static void AddMinTerrainData()
        public static (string, TerrainData) GetTerrainData(int ii)
            else if (ii == 1)
            else if (ii == 2)
            else if (ii == 3)
            else if (ii == 4)
            else if (ii == 5)
            else if (ii == 6)
            else if (ii == 7)
            else if (ii == 8)
```

### DataGenerator/Data/EmoteInfo.cs
- Summary: Utility

*Code excerpt*

```
namespace DataGenerator.Data
    public static class EmoteInfo
        public const int MAX_EMOTES = 10;
        public static void AddEmoteData()
        public static void AddMinEmoteData()
        public static EmoteData GetEmoteData(int ii)
            else if (ii == 1)
            else if (ii == 2)
            else if (ii == 3)
            else if (ii == 4)
            else if (ii == 5)
            else if (ii == 6)
            else if (ii == 7)
            else if (ii == 8)
            else if (ii == 9)
```

### DataGenerator/Data/SkinInfo.cs
- Summary: Utility | [filesystem]

*Code excerpt*

```
namespace DataGenerator.Data
    public static class SkinInfo
        public enum Coloration
        public const int MAX_GROUPS = 3;
        public static void AddSkinData()
        public static void AddMinSkinData()
```

### DataGenerator/Data/ZoneInfoLists.cs
- Summary: Utility | [filesystem]

*Code excerpt*

```
namespace DataGenerator.Data
    public partial class ZoneInfo
        public enum DungeonStage
        private static Dictionary<string, LocalText> specialRows;
        public static void InitStringsAll()
        static MobSpawnStep<MapGenContext> GetUnownSpawns(string unown, int level, bool unrecruitable)
                else if (unown[ii] == '?')
        static PlaceRandomMobsStep<MapGenContext> GetSingleSelectableSpawn(TeamMemberSpawn teamSpawn)
        static IFloorGen getSecretRoom(bool translate, string map_type, int moveBack, string wall, string floor, string water, string grass, string element, SpawnList<TeamMemberSpawn> enemies, params Loc[] locs)
        static IFloorGen getMysteryRoom(bool translate, int zoneLevel, DungeonStage stage, string map_type, int moveBack, bool unrecruitable, bool noExp)
        static RoomGen<T> getBossRoomGen<T>(string id, int baseLv = 3, int scaleNum = 4, int scaleDen = 3) where T : ListMapGenContext
        static AddBossRoomStep<T> getBossRoomStep<T>(string id, int bossIndex = 0) where T : ListMapGenContext
        static IEnumerable<string> IterateGummis()
        static IEnumerable<string> IterateXItems()
        static IEnumerable<string> IteratePinchBerries()
        static IEnumerable<string> IterateVitamins()
        static IEnumerable<string> IterateTypeBerries()
        static IEnumerable<string> IterateApricorns()
        static IEnumerable<string> IterateSilks()
        static IEnumerable<string> IterateLegendaries()
        public enum EvoClass
        public static IEnumerable<string> IterateEvoItems(EvoClass evoClass)
        public enum TMClass
        public static IEnumerable<string> IterateTMs(TMClass tmClass)
        public enum TMDistroClass
        static IEnumerable<string> IterateDistroTMs(TMDistroClass tmClass)
        public static int getTMPrice(string tm_id)
        static IEnumerable<string> IterateTypeBoosters()
        static IEnumerable<string> IterateTypePlates()
        static IEnumerable<string> IterateManmades()
        static IEnumerable<string> IterateMachines()
        public static void CreateContentLists()
```

### DataGenerator/Data/StatusInfo.cs
- Summary: Model

*Code excerpt*

```
namespace DataGenerator.Data
    public static class StatusInfo
        public const int MAX_STATUSES = 150;
        public static void AddStatusData()
        public static void AddMinStatusData()
        public static (string, StatusData) GetStatusData(int ii)
            else if (ii == 1)
            else if (ii == 2)
            else if (ii == 3)
            else if (ii == 4)
            else if (ii == 5)
            else if (ii == 6)
            else if (ii == 7)
            else if (ii == 8)
            else if (ii == 9)
            else if (ii == 10)
            else if (ii == 11)
            else if (ii == 12)
            else if (ii == 13)
            else if (ii == 14)
            else if (ii == 15)
            else if (ii == 16)
            else if (ii == 17)
            else if (ii == 18)
            else if (ii == 19)
            else if (ii == 20)
            else if (ii == 21)
            else if (ii == 22)
            else if (ii == 23)
            else if (ii == 24)
            else if (ii == 25)
            else if (ii == 26)
            else if (ii == 27)
            else if (ii == 28)
            else if (ii == 29)
            else if (ii == 30)
            else if (ii == 31)
            else if (ii == 32)
            else if (ii == 33)
            else if (ii == 34)
            else if (ii == 35)
            else if (ii == 36)
            else if (ii == 37)
            else if (ii == 38)
            else if (ii == 39)
            else if (ii == 40)
            else if (ii == 41)
            else if (ii == 42)
            else if (ii == 43)
            else if (ii == 44)
            else if (ii == 45)
            else if (ii == 46)
            else if (ii == 47)
            else if (ii == 48)
            else if (ii == 49)
            else if (ii == 50)
            else if (ii == 51)
            else if (ii == 52)
            else if (ii == 53)
            else if (ii == 54)
            else if (ii == 55)
            else if (ii == 56)
            else if (ii == 57)
            else if (ii == 58)
            else if (ii == 59)
            else if (ii == 60)
            else if (ii == 61)
            else if (ii == 62)
            else if (ii == 63)
            else if (ii == 64)
            else if (ii == 65)
            else if (ii == 66)
            else if (ii == 67)
            else if (ii == 68)
            else if (ii == 69)
            else if (ii == 70)
            else if (ii == 71)
            else if (ii == 72)
            else if (ii == 73)
            else if (ii == 74)
            else if (ii == 75)
            else if (ii == 76)
            else if (ii == 77)
            else if (ii == 78)
            else if (ii == 79)
            else if (ii == 80)
            else if (ii == 81)
            else if (ii == 82)
            else if (ii == 83)
            else if (ii == 84)
            else if (ii == 85)
            else if (ii == 86)
            else if (ii == 87)
            else if (ii == 88)
            else if (ii == 89)
            else if (ii == 90)
            else if (ii == 91)
            else if (ii == 92)
            else if (ii == 93)
            else if (ii == 94)
            else if (ii == 95)
            else if (ii == 96)
            else if (ii == 97)
            else if (ii == 98)
            else if (ii == 99)
            else if (ii == 100)
            else if (ii == 101)
            else if (ii == 102)
            else if (ii == 103)
            else if (ii == 104)
            else if (ii == 105)
            else if (ii == 106)
            else if (ii == 107)
            else if (ii == 108)
            else if (ii == 109)
            else if (ii == 110)
            else if (ii == 111)
            else if (ii == 112)
            else if (ii == 113)
            else if (ii == 114)
            else if (ii == 115)
            else if (ii == 116)
            else if (ii == 117)
            else if (ii == 118)
            else if (ii == 119)
            else if (ii == 120)
            else if (ii == 121)
            else if (ii == 122)
            else if (ii == 123)
            else if (ii == 124)
            else if (ii == 125)
            else if (ii == 126)
            else if (ii == 127)
            else if (ii == 128)
            else if (ii == 129)
            else if (ii == 130)
            else if (ii == 131)
            else if (ii == 132)
            else if (ii == 133)
            else if (ii == 134)
            else if (ii == 135)
            else if (ii == 136)
            else if (ii == 137)
            else if (ii == 138)
            else if (ii == 139)
            else if (ii == 140)
            else if (ii == 141)
            else if (ii == 142)
            else if (ii == 143)
            else if (status.Name.DefaultText != "")
```

### DataGenerator/Data/Skills/SkillsGen5Plus.cs
- Summary: Model | [state_mutation]

*Code excerpt*

```
namespace DataGenerator.Data
    public partial class SkillInfo
        static void FillSkillsGen5Plus(SkillData skill, int ii, ref string fileName)
            else if (ii == 469)
            else if (ii == 470)
            else if (ii == 471)
            else if (ii == 472)
            else if (ii == 473)
            else if (ii == 474)
            else if (ii == 475)
            else if (ii == 476)
            else if (ii == 477)
            else if (ii == 478)
            else if (ii == 479)
            else if (ii == 480)
            else if (ii == 481)
            else if (ii == 482)
            else if (ii == 483)
            else if (ii == 484)
            else if (ii == 485)
            else if (ii == 486)
            else if (ii == 487)
            else if (ii == 488)
            else if (ii == 489)
            else if (ii == 490)
            else if (ii == 491)
            else if (ii == 492)
            else if (ii == 493)
            else if (ii == 494)
            else if (ii == 495)
            else if (ii == 496)
            else if (ii == 497)
            else if (ii == 498)
            else if (ii == 499)
            else if (ii == 500)
            else if (ii == 501)
            else if (ii == 502)
            else if (ii == 503)
            else if (ii == 504)
            else if (ii == 505)
            else if (ii == 506)
            else if (ii == 507)
            else if (ii == 508)
            else if (ii == 509)
            else if (ii == 510)
            else if (ii == 511)
            else if (ii == 512)
            else if (ii == 513)
            else if (ii == 514)
            else if (ii == 515)
            else if (ii == 516)
            else if (ii == 517)
            else if (ii == 518)
            else if (ii == 519)
            else if (ii == 520)
            else if (ii == 521)
            else if (ii == 522)
            else if (ii == 523)
            else if (ii == 524)
            else if (ii == 525)
            else if (ii == 526)
            else if (ii == 527)
            else if (ii == 528)
            else if (ii == 529)
            else if (ii == 530)
            else if (ii == 531)
            else if (ii == 532)
            else if (ii == 533)
            else if (ii == 534)
            else if (ii == 535)
            else if (ii == 536)
            else if (ii == 537)
            else if (ii == 538)
            else if (ii == 539)
            else if (ii == 540)
            else if (ii == 541)
            else if (ii == 542)
            else if (ii == 543)
            else if (ii == 544)
            else if (ii == 545)
            else if (ii == 546)
            else if (ii == 547)
            else if (ii == 548)
            else if (ii == 549)
            else if (ii == 550)
            else if (ii == 551)
            else if (ii == 552)
            else if (ii == 553)
            else if (ii == 554)
            else if (ii == 555)
            else if (ii == 556)
            else if (ii == 557)
            else if (ii == 558)
            else if (ii == 559)
            else if (ii == 560)
            else if (ii == 561)
            else if (ii == 562)
            else if (ii == 563)
            else if (ii == 564)
            else if (ii == 565)
            else if (ii == 566)
            else if (ii == 567)
            else if (ii == 568)
            else if (ii == 569)
            else if (ii == 570)
            else if (ii == 571)
            else if (ii == 572)
            else if (ii == 573)
            else if (ii == 574)
            else if (ii == 575)
            else if (ii == 576)
            else if (ii == 577)
            else if (ii == 578)
            else if (ii == 579)
            else if (ii == 580)
            else if (ii == 581)
            else if (ii == 582)
            else if (ii == 583)
            else if (ii == 584)
            else if (ii == 585)
            else if (ii == 586)
            else if (ii == 587)
            else if (ii == 588)
            else if (ii == 589)
            else if (ii == 590)
            else if (ii == 591)
            else if (ii == 592)
            else if (ii == 593)
            else if (ii == 594)
            else if (ii == 595)
            else if (ii == 596)
            else if (ii == 597)
            else if (ii == 598)
            else if (ii == 599)
            else if (ii == 600)
            else if (ii == 601)
            else if (ii == 602)
            else if (ii == 603)
            else if (ii == 604)
            else if (ii == 605)
            else if (ii == 606)
            else if (ii == 607)
            else if (ii == 608)
            else if (ii == 609)
            else if (ii == 610)
            else if (ii == 611)
            else if (ii == 612)
            else if (ii == 613)
            else if (ii == 614)
            else if (ii == 615)
            else if (ii == 616)
            else if (ii == 617)
            else if (ii == 618)
            else if (ii == 619)
            else if (ii == 620)
            else if (ii == 621)
            else if (ii == 622)
            else if (ii == 623)
            else if (ii == 624)
            else if (ii == 625)
            else if (ii == 626)
            else if (ii == 627)
            else if (ii == 628)
            else if (ii == 629)
            else if (ii == 630)
            else if (ii == 631)
            else if (ii == 632)
            else if (ii == 633)
            else if (ii == 634)
            else if (ii == 635)
            else if (ii == 636)
            else if (ii == 637)
            else if (ii == 638)
            else if (ii == 639)
            else if (ii == 640)
            else if (ii == 641)
            else if (ii == 642)
            else if (ii == 643)
            else if (ii == 644)
            else if (ii == 645)
            else if (ii == 646)
            else if (ii == 647)
            else if (ii == 648)
            else if (ii == 649)
            else if (ii == 650)
            else if (ii == 651)
            else if (ii == 652)
            else if (ii == 653)
            else if (ii == 654)
            else if (ii == 655)
            else if (ii == 656)
            else if (ii == 657)
            else if (ii == 658)
            else if (ii == 659)
            else if (ii == 660)
            else if (ii == 661)
            else if (ii == 662)
            else if (ii == 663)
            else if (ii == 664)
            else if (ii == 665)
            else if (ii == 666)
            else if (ii == 667)
            else if (ii == 668)
            else if (ii == 669)
            else if (ii == 670)
            else if (ii == 671)
            else if (ii == 672)
            else if (ii == 673)
            else if (ii == 674)
            else if (ii == 675)
            else if (ii == 676)
            else if (ii == 677)
            else if (ii == 678)
            else if (ii == 679)
            else if (ii == 680)
            else if (ii == 681)
            else if (ii == 682)
            else if (ii == 683)
            else if (ii == 684)
            else if (ii == 685)
            else if (ii == 686)
            else if (ii == 687)
            else if (ii == 688)
            else if (ii == 689)
            else if (ii == 690)
            else if (ii == 691)
            else if (ii == 692)
            else if (ii == 693)
            else if (ii == 694)
            else if (ii == 695)
            else if (ii == 696)
            else if (ii == 697)
            else if (ii == 698)
            else if (ii == 699)
            else if (ii == 700)
            else if (ii == 701)
            else if (ii == 702)
            else if (ii == 703)
            else if (ii == 704)
            else if (ii == 705)
            else if (ii == 706)
            else if (ii == 707)
            else if (ii == 708)
            else if (ii == 709)
            else if (ii == 710)
            else if (ii == 711)
            else if (ii == 712)
            else if (ii == 713)
            else if (ii == 714)
            else if (ii == 715)
            else if (ii == 716)
            else if (ii == 717)
            else if (ii == 718)
            else if (ii == 719)
            else if (ii == 720)
            else if (ii == 721)
            else if (ii == 722)
            else if (ii == 723)
            else if (ii == 724)
            else if (ii == 725)
            else if (ii == 726)
            else if (ii == 727)
            else if (ii == 728)
            else if (ii == 729)
            else if (ii == 730)
            else if (ii == 731)
            else if (ii == 732)
            else if (ii == 733)
            else if (ii == 734)
            else if (ii == 735)
            else if (ii == 736)
            else if (ii == 737)
            else if (ii == 738)
            else if (ii == 739)
            else if (ii == 740)
            else if (ii == 741)
            else if (ii == 742)
            else if (ii == 743)
            else if (ii == 744)
            else if (ii == 745)
            else if (ii == 746)
            else if (ii == 747)
            else if (ii == 748)
            else if (ii == 749)
            else if (ii == 750)
            else if (ii == 751)
            else if (ii == 752)
            else if (ii == 753)
            else if (ii == 754)
            else if (ii == 755)
            else if (ii == 756)
            else if (ii == 757)
            else if (ii == 758)
            else if (ii == 759)
            else if (ii == 760)
            else if (ii == 761)
            else if (ii == 762)
            else if (ii == 763)
            else if (ii == 764)
            else if (ii == 765)
            else if (ii == 766)
            else if (ii == 767)
            else if (ii == 768)
            else if (ii == 769)
            else if (ii == 770)
            else if (ii == 771)
            else if (ii == 772)
            else if (ii == 773)
            else if (ii == 774)
            else if (ii == 775)
            else if (ii == 776)
            else if (ii == 777)
            else if (ii == 778)
            else if (ii == 779)
            else if (ii == 780)
            else if (ii == 781)
            else if (ii == 782)
            else if (ii == 783)
            else if (ii == 784)
            else if (ii == 785)
            else if (ii == 786)
            else if (ii == 787)
            else if (ii == 788)
            else if (ii == 789)
            else if (ii == 790)
            else if (ii == 791)
            else if (ii == 792)
            else if (ii == 793)
            else if (ii == 794)
            else if (ii == 795)
            else if (ii == 796)
            else if (ii == 797)
            else if (ii == 798)
            else if (ii == 799)
            else if (ii == 800)
            else if (ii == 801)
            else if (ii == 802)
            else if (ii == 803)
            else if (ii == 804)
            else if (ii == 805)
            else if (ii == 806)
            else if (ii == 807)
            else if (ii == 808)
            else if (ii == 809)
            else if (ii == 810)
            else if (ii == 811)
            else if (ii == 812)
            else if (ii == 813)
            else if (ii == 814)
            else if (ii == 815)
            else if (ii == 816)
            else if (ii == 817)
            else if (ii == 818)
            else if (ii == 819)
            else if (ii == 820)
            else if (ii == 821)
            else if (ii == 822)
            else if (ii == 823)
            else if (ii == 824)
            else if (ii == 825)
            else if (ii == 826)
            else if (ii == 827)
            else if (ii == 828)
            else if (ii == 829)
            else if (ii == 830)
            else if (ii == 831)
            else if (ii == 832)
            else if (ii == 833)
            else if (ii == 834)
            else if (ii == 835)
            else if (ii == 836)
            else if (ii == 837)
            else if (ii == 838)
            else if (ii == 839)
            else if (ii == 840)
            else if (ii == 841)
            else if (ii == 842)
            else if (ii == 843)
            else if (ii == 844)
            else if (ii == 845)
            else if (ii == 846)
            else if (ii == 847)
            else if (ii == 848)
            else if (ii == 849)
            else if (ii == 850)
            else if (ii == 851)
            else if (ii == 852)
            else if (ii == 853)
            else if (ii == 854)
            else if (ii == 855)
            else if (ii == 856)
            else if (ii == 857)
            else if (ii == 858)
            else if (ii == 859)
            else if (ii == 860)
            else if (ii == 861)
            else if (ii == 862)
            else if (ii == 863)
            else if (ii == 864)
            else if (ii == 865)
            else if (ii == 866)
            else if (ii == 867)
            else if (ii == 868)
            else if (ii == 869)
            else if (ii == 870)
            else if (ii == 871)
            else if (ii == 872)
            else if (ii == 873)
            else if (ii == 874)
            else if (ii == 875)
            else if (ii == 876)
            else if (ii == 877)
            else if (ii == 878)
            else if (ii == 879)
            else if (ii == 880)
            else if (ii == 881)
            else if (ii == 882)
            else if (ii == 883)
            else if (ii == 884)
            else if (ii == 885)
            else if (ii == 886)
            else if (ii == 887)
            else if (ii == 888)
            else if (ii == 889)
            else if (ii == 890)
            else if (ii == 891)
            else if (ii == 892)
            else if (ii == 893)
            else if (ii == 894)
            else if (ii == 895)
            else if (ii == 896)
            else if (ii == 897)
            else if (ii == 898)
            else if (ii == 899)
            else if (ii == 900)
```

### DataGenerator/Data/Skills/SkillInfo.cs
- Summary: Utility

*Code excerpt*

```
namespace DataGenerator.Data
    public partial class SkillInfo
        public const int MAX_SKILLS = 901;
        public static void AddUnreleasedMoveData()
        public static void AddMoveDataToAnims(params int[] movesToAdd)
        public static void AddMoveData(params int[] movesToAdd)
        public static (string, SkillData) GetSkillData(int ii)
            else if (skill.Name.DefaultText != "")
            else if (skill.Name.DefaultText.StartsWith("="))
        public static void AddMinMoveData()
```

### DataGenerator/Data/Skills/SkillsPMD.cs
- Summary: Model | [state_mutation]

*Code excerpt*

```
namespace DataGenerator.Data
    public partial class SkillInfo
        static void FillSkillsPMD(SkillData skill, int ii, ref string fileName)
            else if (ii == 1)
            else if (ii == 2)
            else if (ii == 3)
            else if (ii == 4)
            else if (ii == 5)
            else if (ii == 6)
            else if (ii == 7)
            else if (ii == 8)
            else if (ii == 9)
            else if (ii == 10)
            else if (ii == 11)
            else if (ii == 12)
            else if (ii == 13)
            else if (ii == 14)
            else if (ii == 15)
            else if (ii == 16)
            else if (ii == 17)
            else if (ii == 18)
            else if (ii == 19)
            else if (ii == 20)
            else if (ii == 21)
            else if (ii == 22)
            else if (ii == 23)
            else if (ii == 24)
            else if (ii == 25)
            else if (ii == 26)
            else if (ii == 27)
            else if (ii == 28)
            else if (ii == 29)
            else if (ii == 30)
            else if (ii == 31)
            else if (ii == 32)
            else if (ii == 33)
            else if (ii == 34)
            else if (ii == 35)
            else if (ii == 36)
            else if (ii == 37)
            else if (ii == 38)
            else if (ii == 39)
            else if (ii == 40)
            else if (ii == 41)
            else if (ii == 42)
            else if (ii == 43)
            else if (ii == 44)
            else if (ii == 45)
            else if (ii == 46)
            else if (ii == 47)
            else if (ii == 48)
            else if (ii == 49)
            else if (ii == 50)
            else if (ii == 51)
            else if (ii == 52)
            else if (ii == 53)
            else if (ii == 54)
            else if (ii == 55)
            else if (ii == 56)
            else if (ii == 57)
            else if (ii == 58)
            else if (ii == 59)
            else if (ii == 60)
            else if (ii == 61)
            else if (ii == 62)
            else if (ii == 63)
            else if (ii == 64)
            else if (ii == 65)
            else if (ii == 66)
            else if (ii == 67)
            else if (ii == 68)
            else if (ii == 69)
            else if (ii == 70)
            else if (ii == 71)
            else if (ii == 72)
            else if (ii == 73)
            else if (ii == 74)
            else if (ii == 75)
            else if (ii == 76)
            else if (ii == 77)
            else if (ii == 78)
            else if (ii == 79)
            else if (ii == 80)
            else if (ii == 81)
            else if (ii == 82)
            else if (ii == 83)
            else if (ii == 84)
            else if (ii == 85)
            else if (ii == 86)
            else if (ii == 87)
            else if (ii == 88)
            else if (ii == 89)
            else if (ii == 90)
            else if (ii == 91)
            else if (ii == 92)
            else if (ii == 93)
            else if (ii == 94)
            else if (ii == 95)
            else if (ii == 96)
            else if (ii == 97)
            else if (ii == 98)
            else if (ii == 99)
            else if (ii == 100)
            else if (ii == 101)
            else if (ii == 102)
            else if (ii == 103)
            else if (ii == 104)
            else if (ii == 105)
            else if (ii == 106)
            else if (ii == 107)
            else if (ii == 108)
            else if (ii == 109)
            else if (ii == 110)
            else if (ii == 111)
            else if (ii == 112)
            else if (ii == 113)
            else if (ii == 114)
            else if (ii == 115)
            else if (ii == 116)
            else if (ii == 117)
            else if (ii == 118)
            else if (ii == 119)
            else if (ii == 120)
            else if (ii == 121)
            else if (ii == 122)
            else if (ii == 123)
            else if (ii == 124)
            else if (ii == 125)
            else if (ii == 126)
            else if (ii == 127)
            else if (ii == 128)
            else if (ii == 129)
            else if (ii == 130)
            else if (ii == 131)
            else if (ii == 132)
            else if (ii == 133)
            else if (ii == 134)
            else if (ii == 135)
            else if (ii == 136)
            else if (ii == 137)
            else if (ii == 138)
            else if (ii == 139)
            else if (ii == 140)
            else if (ii == 141)
            else if (ii == 142)
            else if (ii == 143)
            else if (ii == 144)
            else if (ii == 145)
            else if (ii == 146)
            else if (ii == 147)
            else if (ii == 148)
            else if (ii == 149)
            else if (ii == 150)
            else if (ii == 151)
            else if (ii == 152)
            else if (ii == 153)
            else if (ii == 154)
            else if (ii == 155)
            else if (ii == 156)
            else if (ii == 157)
            else if (ii == 158)
            else if (ii == 159)
            else if (ii == 160)
            else if (ii == 161)
            else if (ii == 162)
            else if (ii == 163)
            else if (ii == 164)
            else if (ii == 165)
            else if (ii == 166)
            else if (ii == 167)
            else if (ii == 168)
            else if (ii == 169)
            else if (ii == 170)
            else if (ii == 171)
            else if (ii == 172)
            else if (ii == 173)
            else if (ii == 174)
            else if (ii == 175)
            else if (ii == 176)
            else if (ii == 177)
            else if (ii == 178)
            else if (ii == 179)
            else if (ii == 180)
            else if (ii == 181)
            else if (ii == 182)
            else if (ii == 183)
            else if (ii == 184)
            else if (ii == 185)
            else if (ii == 186)
            else if (ii == 187)
            else if (ii == 188)
            else if (ii == 189)
            else if (ii == 190)
            else if (ii == 191)
            else if (ii == 192)
            else if (ii == 193)
            else if (ii == 194)
            else if (ii == 195)
            else if (ii == 196)
            else if (ii == 197)
            else if (ii == 198)
            else if (ii == 199)
            else if (ii == 200)
            else if (ii == 201)
            else if (ii == 202)
            else if (ii == 203)
            else if (ii == 204)
            else if (ii == 205)
            else if (ii == 206)
            else if (ii == 207)
            else if (ii == 208)
            else if (ii == 209)
            else if (ii == 210)
            else if (ii == 211)
            else if (ii == 212)
            else if (ii == 213)
            else if (ii == 214)
            else if (ii == 215)
            else if (ii == 216)
            else if (ii == 217)
            else if (ii == 218)
            else if (ii == 219)
            else if (ii == 220)
            else if (ii == 221)
            else if (ii == 222)
            else if (ii == 223)
            else if (ii == 224)
            else if (ii == 225)
            else if (ii == 226)
            else if (ii == 227)
            else if (ii == 228)
            else if (ii == 229)
            else if (ii == 230)
            else if (ii == 231)
            else if (ii == 232)
            else if (ii == 233)
            else if (ii == 234)
            else if (ii == 235)
            else if (ii == 236)
            else if (ii == 237)
            else if (ii == 238)
            else if (ii == 239)
            else if (ii == 240)
            else if (ii == 241)
            else if (ii == 242)
            else if (ii == 243)
            else if (ii == 244)
            else if (ii == 245)
            else if (ii == 246)
            else if (ii == 247)
            else if (ii == 248)
            else if (ii == 249)
            else if (ii == 250)
            else if (ii == 251)
            else if (ii == 252)
            else if (ii == 253)
            else if (ii == 254)
            else if (ii == 255)
            else if (ii == 256)
            else if (ii == 257)
            else if (ii == 258)
            else if (ii == 259)
            else if (ii == 260)
            else if (ii == 261)
            else if (ii == 262)
            else if (ii == 263)
            else if (ii == 264)
            else if (ii == 265)
            else if (ii == 266)
            else if (ii == 267)
            else if (ii == 268)
            else if (ii == 269)
            else if (ii == 270)
            else if (ii == 271)
            else if (ii == 272)
            else if (ii == 273)
            else if (ii == 274)
            else if (ii == 275)
            else if (ii == 276)
            else if (ii == 277)
            else if (ii == 278)
            else if (ii == 279)
            else if (ii == 280)
            else if (ii == 281)
            else if (ii == 282)
            else if (ii == 283)
            else if (ii == 284)
            else if (ii == 285)
            else if (ii == 286)
            else if (ii == 287)
            else if (ii == 288)
            else if (ii == 289)
            else if (ii == 290)
            else if (ii == 291)
            else if (ii == 292)
            else if (ii == 293)
            else if (ii == 294)
            else if (ii == 295)
            else if (ii == 296)
            else if (ii == 297)
            else if (ii == 298)
            else if (ii == 299)
            else if (ii == 300)
            else if (ii == 301)
            else if (ii == 302)
            else if (ii == 303)
            else if (ii == 304)
            else if (ii == 305)
            else if (ii == 306)
            else if (ii == 307)
            else if (ii == 308)
            else if (ii == 309)
            else if (ii == 310)
            else if (ii == 311)
            else if (ii == 312)
            else if (ii == 313)
            else if (ii == 314)
            else if (ii == 315)
            else if (ii == 316)
            else if (ii == 317)
            else if (ii == 318)
            else if (ii == 319)
            else if (ii == 320)
            else if (ii == 321)
            else if (ii == 322)
            else if (ii == 323)
            else if (ii == 324)
            else if (ii == 325)
            else if (ii == 326)
            else if (ii == 327)
            else if (ii == 328)
            else if (ii == 329)
            else if (ii == 330)
            else if (ii == 331)
            else if (ii == 332)
            else if (ii == 333)
            else if (ii == 334)
            else if (ii == 335)
            else if (ii == 336)
            else if (ii == 337)
            else if (ii == 338)
            else if (ii == 339)
            else if (ii == 340)
            else if (ii == 341)
            else if (ii == 342)
            else if (ii == 343)
            else if (ii == 344)
            else if (ii == 345)
            else if (ii == 346)
            else if (ii == 347)
            else if (ii == 348)
            else if (ii == 349)
            else if (ii == 350)
            else if (ii == 351)
            else if (ii == 352)
            else if (ii == 353)
            else if (ii == 354)
            else if (ii == 355)
            else if (ii == 356)
            else if (ii == 357)
            else if (ii == 358)
            else if (ii == 359)
            else if (ii == 360)
            else if (ii == 361)
            else if (ii == 362)
            else if (ii == 363)
            else if (ii == 364)
            else if (ii == 365)
            else if (ii == 366)
            else if (ii == 367)
            else if (ii == 368)
            else if (ii == 369)
            else if (ii == 370)
            else if (ii == 371)
            else if (ii == 372)
            else if (ii == 373)
            else if (ii == 374)
            else if (ii == 375)
            else if (ii == 376)
            else if (ii == 377)
            else if (ii == 378)
            else if (ii == 379)
            else if (ii == 380)
            else if (ii == 381)
            else if (ii == 382)
            else if (ii == 383)
            else if (ii == 384)
            else if (ii == 385)
            else if (ii == 386)
            else if (ii == 387)
            else if (ii == 388)
            else if (ii == 389)
            else if (ii == 390)
            else if (ii == 391)
            else if (ii == 392)
            else if (ii == 393)
            else if (ii == 394)
            else if (ii == 395)
            else if (ii == 396)
            else if (ii == 397)
            else if (ii == 398)
            else if (ii == 399)
            else if (ii == 400)
            else if (ii == 401)
            else if (ii == 402)
            else if (ii == 403)
            else if (ii == 404)
            else if (ii == 405)
            else if (ii == 406)
            else if (ii == 407)
            else if (ii == 408)
            else if (ii == 409)
            else if (ii == 410)
            else if (ii == 411)
            else if (ii == 412)
            else if (ii == 413)
            else if (ii == 414)
            else if (ii == 415)
            else if (ii == 416)
            else if (ii == 417)
            else if (ii == 418)
            else if (ii == 419)
            else if (ii == 420)
            else if (ii == 421)
            else if (ii == 422)
            else if (ii == 423)
            else if (ii == 424)
            else if (ii == 425)
            else if (ii == 426)
            else if (ii == 427)
            else if (ii == 428)
            else if (ii == 429)
            else if (ii == 430)
            else if (ii == 431)
            else if (ii == 432)
            else if (ii == 433)
            else if (ii == 434)
            else if (ii == 435)
            else if (ii == 436)
            else if (ii == 437)
            else if (ii == 438)
            else if (ii == 439)
            else if (ii == 440)
            else if (ii == 441)
            else if (ii == 442)
            else if (ii == 443)
            else if (ii == 444)
            else if (ii == 445)
            else if (ii == 446)
            else if (ii == 447)
            else if (ii == 448)
            else if (ii == 449)
            else if (ii == 450)
            else if (ii == 451)
            else if (ii == 452)
            else if (ii == 453)
            else if (ii == 454)
            else if (ii == 455)
            else if (ii == 456)
            else if (ii == 457)
            else if (ii == 458)
            else if (ii == 459)
            else if (ii == 460)
            else if (ii == 461)
            else if (ii == 462)
            else if (ii == 463)
            else if (ii == 464)
            else if (ii == 465)
            else if (ii == 466)
            else if (ii == 467)
```

### DataGenerator/Data/Zones/ZoneInfoBase.cs
- Summary: Model

*Code excerpt*

```
namespace DataGenerator.Data
    public partial class ZoneInfo
        static void FillDebugZone(ZoneData zone)
                        else if (level[jj][ii] == '~')
            else if (continuous)
                            else if (level[jj][xx] == '~')
                            else if (level[jj][ii] == '~')
                    else if (ii == 1)
                    else if (ii == 1)
        static void FillHubZone(ZoneData zone)
        static void FillTrainingMaze(ZoneData zone)
                else if (nn == 2)
                else if (nn == 3)
                        else if (level[jj][ii] == '~')
        public static void AddMinZoneData()
            else if (zone.Name.DefaultText != "")
        public static void AddTestTextureData<T>(MapGen<T> layout, string block, string ground, string water, bool independent = false) where T : BaseMapGenContext
        public static void SetTestTileData(Tile tile, string block, string ground, string water)
            else if (tile.ID == "water")
```

### DataGenerator/Data/Zones/ZoneInfoHelpers.cs
- Summary: Model

*Code excerpt*

```
namespace DataGenerator.Data
    public partial class ZoneInfo
        static readonly Priority PR_FILE_LOAD = new Priority(-7);
        static readonly Priority PR_FLOOR_DATA = new Priority(-6);
        static readonly Priority PR_GRID_INIT = new Priority(-5);
        static readonly Priority PR_GRID_GEN = new Priority(-4);
        static readonly Priority PR_GRID_GEN_EXTRA = new Priority(-4, 1);
        static readonly Priority PR_ROOMS_INIT = new Priority(-3);
        static readonly Priority PR_ROOMS_GEN = new Priority(-2);
        static readonly Priority PR_ROOMS_PRE_VAULT = new Priority(-2, 1);
        static readonly Priority PR_ROOMS_GEN_EXTRA = new Priority(-2, 2);
        static readonly Priority PR_ROOMS_PRE_VAULT_CLAMP = new Priority(-2, 5);
        static readonly Priority PR_TILES_INIT = new Priority(-1);
        static readonly Priority PR_TILES_GEN = new Priority(0);
        static readonly Priority PR_TILES_BARRIER = new Priority(0, 1);
        static readonly Priority PR_TILES_GEN_EXTRA = new Priority(0, 2);
        static readonly Priority PR_TILES_GEN_TUNNEL = new Priority(0, 3);
        static readonly Priority PR_RESPAWN_MONEY = new Priority(1);
        static readonly Priority PR_RESPAWN_ITEM = new Priority(1, 1);
        static readonly Priority PR_RESPAWN_MOB = new Priority(1, 2);
        static readonly Priority PR_RESPAWN_TRAP = new Priority(1, 3);
        static readonly Priority PR_EXITS = new Priority(2);
        static readonly Priority PR_EXITS_RESCUE = new Priority(2, 1);
        static readonly Priority PR_EXITS_DETOUR = new Priority(2, 2);
        static readonly Priority PR_WATER = new Priority(3);
        static readonly Priority PR_WATER_DIAG = new Priority(3, 1);
        static readonly Priority PR_WATER_DE_ISOLATE = new Priority(3, 2);
        static readonly Priority PR_TEXTURES = new Priority(4);
        static readonly Priority PR_HOUSES = new Priority(4, 1);
        static readonly Priority PR_SHOPS = new Priority(4, 2);
        static readonly Priority PR_SPAWN_TRAPS = new Priority(5);
        static readonly Priority PR_COMPASS = new Priority(5, 1);
        static readonly Priority PR_SPAWN_MONEY = new Priority(6);
        static readonly Priority PR_SPAWN_ITEMS = new Priority(6, 1);
        static readonly Priority PR_SPAWN_ITEMS_EXTRA = new Priority(6, 1, 1);
        static readonly Priority PR_SPAWN_MOBS = new Priority(6, 2);
        static readonly Priority PR_SPAWN_MOBS_EXTRA = new Priority(6, 2, 1);
        static readonly Priority PR_DBG_CHECK = new Priority(7);
        public static void AddTitleDrop<T>(MapGen<T> layout) where T : BaseMapGenContext
        public static void AddFloorData<T>(MapGen<T> layout, string music, int timeLimit, Map.SightRange tileSight, Map.SightRange charSight) where T : BaseMapGenContext
        public static void AddFloorFakeItems<T>(MapGen<T> layout, Dictionary<ItemFake, MobSpawn> spawnTable) where T : BaseMapGenContext
        public static void AddItemSpreadZoneStep(ZoneSegmentBase floorSegment, SpreadPlanBase spreadPlan, params MapItem[] items)
        public static void AddItemSpreadZoneStep(ZoneSegmentBase floorSegment, SpreadPlanBase spreadPlan, SpawnList<MapItem> items)
        public enum EvoRoomType
        public static void AddEvoZoneStep(ZoneSegmentBase floorSegment, SpreadPlanBase spreadPlan, EvoRoomType roomType)
        public static void AddHiddenStairStep(ZoneSegmentBase floorSegment, SpreadPlanBase spreadPlan, int segDiff)
        public static void AddMysteriosityZoneStep(ZoneSegmentBase floorSegment, SpreadPlanBase spreadPlan, int baseChance, int segDiff)
        public static void AddRoamingLegendZoneStep(ZoneSegmentBase floorSegment, int floorNum, string saveVar, string species, string move1, string move2, string move3, string move4, string item)
        public static void AddHiddenLegendZoneStep(ZoneSegmentBase floorSegment, int floorNum, string saveVar, string species)
        public static void AddTutorZoneStep(ZoneSegmentBase floorSegment, SpreadPlanBase spreadPlan, IntRange cost, List<string> tutorElements, int discriminator = 0)
        public static void AddDefaultMapStatus<T>(MapGen<T> layout, string setterID, params string[] defaultStatus) where T : BaseMapGenContext
        public static void AddTextureData<T>(MapGen<T> layout, string block, string ground, string water, string element, bool layered = false) where T : BaseMapGenContext
        public static void AddSpecificTextureData<T>(MapGen<T> layout, string block, string ground, string water, string grass, string element) where T : BaseMapGenContext
        public static void AddRespawnData<T>(MapGen<T> layout, int maxFoes, int respawnTime) where T : BaseMapGenContext
        public static void AddRadiusRespawnData<T>(MapGen<T> layout, int radius, int maxFoes, int respawnTime) where T : BaseMapGenContext
        public static void AddRadiusDespawnData<T>(MapGen<T> layout, int radius, int despawnTime) where T : BaseMapGenContext
        public static void AddEnemySpawnData<T>(MapGen<T> layout, int clumpFactor, RandRange amount, ConnectivityRoom.Connectivity connectivity = ConnectivityRoom.Connectivity.Main) where T : ListMapGenContext
        public static void AddRadiusEnemySpawnData<T>(MapGen<T> layout, int radius, RandRange amount) where T : ListMapGenContext
        public static MoneySpawnZoneStep GetMoneySpawn(int level, int floors_in)
        public static SpeciesItemListSpawner<T> GetLegendaryItemSpawner<T>(bool subLegend, bool boxLegend, bool mythical) where T : BaseMapGenContext
        public static SpeciesItemListSpawner<T> GetLegendaryItemSpawner<T>(bool subLegend, bool boxLegend, bool mythical, RandRange rand) where T : BaseMapGenContext
        public static void AddMoneyData<T>(MapGen<T> layout, RandRange divAmount, bool includeHalls = false, ConnectivityRoom.Connectivity connectivity = ConnectivityRoom.Connectivity.None) where T : ListMapGenContext
        public static void AddMoneyTrails<T>(MapGen<T> layout, RandRange trailLength, IntRange placementValue, IStepSpawner<T, MapItem> terminalSpawn, ConnectivityRoom.Connectivity connectivity = ConnectivityRoom.Connectivity.None) where T : MapGenContext
        public static void AddItemData<T>(MapGen<T> layout, RandRange amount, int successPercent, bool includeHalls = false, ConnectivityRoom.Connectivity connectivity = ConnectivityRoom.Connectivity.Main) where T : ListMapGenContext
        public static void AddInitGridStep<T>(MapGen<T> layout, int cellX, int cellY, int cellWidth, int cellHeight, int thickness = 1, bool wrap = false) where T : MapGenContext
        public static void AddInitListStep<T>(MapGen<T> layout, int width, int height, bool wrap = false) where T : ListMapGenContext
        public static void AddDrawGridSteps<T>(MapGen<T> layout) where T : MapGenContext
        public static void AddDrawListSteps<T>(MapGen<T> layout) where T : ListMapGenContext
        public static void AddWaterSteps<T>(MapGen<T> layout, string terrain, RandRange percent, bool eraseIsolated = true) where T : BaseMapGenContext
        public static void AddBlobWaterSteps<T>(MapGen<T> layout, string terrain, RandRange amount, IntRange size, bool eraseIsolated = true) where T : StairsMapGenContext
        public static void AddPatternWaterSteps<T>(MapGen<T> layout, string terrain, RandRange amount, SpawnList<string> planSpawns, bool eraseIsolated = true) where T : StairsMapGenContext
        public static void AddTerrainPatternSteps<T>(MapGen<T> layout, string terrain, RandRange amount, SpawnList<PatternPlan> planSpawns,
        public static void AddGrassSteps<T>(MapGen<T> layout, RandRange roomBlobCount, IntRange roomBlobSize, RandRange hallPercent) where T : BaseMapGenContext
        public static void AddSingleTrapStep<T>(MapGen<T> layout, RandRange amount, string id, bool revealed = true, bool includeHalls = false, ConnectivityRoom.Connectivity connectivity = ConnectivityRoom.Connectivity.Main) where T : ListMapGenContext
        public static void AddTrapsSteps<T>(MapGen<T> layout, RandRange amount, bool includeHalls = false, ConnectivityRoom.Connectivity connectivity = ConnectivityRoom.Connectivity.Main) where T : ListMapGenContext
        public static void AddTrapListStep<T>(MapGen<T> layout, RandRange amount, SpawnList<EffectTile> effectTileSpawns, bool includeHalls = false, ConnectivityRoom.Connectivity connectivity = ConnectivityRoom.Connectivity.Main) where T : ListMapGenContext
        public static PatternSpawnCenterStep<T, EffectTile> CreateTrapPatternStep<T>(RandRange amount, SpawnList<PatternPlan> planSpawns, SpawnList<EffectTile> spawner, SpawnList<EffectTile> centerSpawner, int spawnChance, ConnectivityRoom.Connectivity connectivity = ConnectivityRoom.Connectivity.Main) where T : ListMapGenContext
        public static void AddTrapSweepStep<T>(MapGen<T> layout, RandRange amount, string id, bool revealed = true, bool includeHalls = false, ConnectivityRoom.Connectivity connectivity = ConnectivityRoom.Connectivity.Main) where T : ListMapGenContext
        static void AddStairStep<T>(MapGen<T> layout, bool goDown, int minDistance = 3)
        static void AddSpecificSpawn<TGenContext, TSpawnable>(MapGen<TGenContext> layout, List<(TSpawnable item, Loc loc)> items, Priority priority)
        static void AddSpecificSpawnPool<TGenContext, TSpawnable>(MapGen<TGenContext> layout, List<(List<TSpawnable> items, Loc loc)> items, Priority priority)
        static void AddSpecificSpawnPool<TGenContext, TSpawnable>(MapGen<TGenContext> layout, List<(SpawnList<TSpawnable> items, Loc loc)> items, Priority priority)
        public static RoomGenSpecific<T> CreateRoomGenSpecific<T>(string[] level) where T : class, ITiledGenContext
                    else if (level[yy][xx] == '#')
                    else if (level[yy][xx] == '~')
                    else if (level[yy][xx] == '^')
                    else if (level[yy][xx] == '_')
        public static AddBossRoomStep<T> CreateGenericBossRoomStep<T>(IRandPicker<RoomGen<T>> bossRooms, int bossIndex = 0) where T : ListMapGenContext
        public static RoomGenSpecific<T> CreateRoomGenSpecificBoss<T>(string id, string[] level, Loc trigger, List<MobSpawn> mobs, bool severe) where T : ListMapGenContext
                    else if (level[yy][xx] == '#')
                    else if (level[yy][xx] == '~')
                    else if (level[yy][xx] == '^')
                    else if (level[yy][xx] == '_')
        public static RoomGenPostProcSpecific<MapGenContext> CreateRoomGenPostProcSpecific(string[] level)
                    else if (level[yy][xx] == '#')
                    else if (level[yy][xx] == '~')
                    else if (level[yy][xx] == '^')
                    else if (level[yy][xx] == '_')
        static void AddSpecificRoom(GridPathSpecific<MapGenContext> path, Loc start, Loc size, RoomGen<MapGenContext> roomGen, bool immutable = true)
        static SpecificTeamSpawner CreateSetMobTeam(Loc loc, string species, string ability, string move1, string move2, string move3, string move4, int level, string tactic = "tit_for_tat")
        static List<BaseRoomFilter> GetImmutableFilterList()
        static List<BaseRoomFilter> GetAntiFilterList(params RoomComponent[] components)
        static TeamMemberSpawn GetBoostedTeamMob(string species, string ability, string move1, string move2, string move3, string move4, RandRange level, int boost,
        static TeamMemberSpawn GetBoostedTeamMob(string species, string ability, string move1, string move2, string move3, string move4, RandRange level, int boost,
        static TeamMemberSpawn GetBoostedTeamMob(MonsterID id, string ability, string move1, string move2, string move3, string move4, RandRange level, int boost,
        static TeamMemberSpawn GetTeamMob(string species, string ability, string move1, string move2, string move3, string move4, RandRange level,
        static TeamMemberSpawn GetTeamMob(MonsterID id, string ability, string move1, string move2, string move3, string move4, RandRange level,
        static TeamMemberSpawn GetTeamMob(string species, string ability, string move1, string move2, string move3, string move4, RandRange level,
        static TeamMemberSpawn GetTeamMob(MonsterID id, string ability, string move1, string move2, string move3, string move4, RandRange level,
        static MobSpawn GetGenericMob(string species, string ability, string move1, string move2, string move3, string move4, RandRange level,
        static MobSpawn GetGenericMob(MonsterID id, string ability, string move1, string move2, string move3, string move4, RandRange level,
        static MobSpawn GetGuardMob(string species, string ability, string move1, string move2, string move3, string move4, RandRange level,
        static MobSpawn GetGuardMob(MonsterID id, string ability, string move1, string move2, string move3, string move4, RandRange level,
        static MobSpawn GetChaserMob(string species, string ability, string move1, string move2, string move3, string move4, RandRange level,
        static MobSpawn GetFOEMob(string species, string ability, string move1, string move2, string move3, string move4, int baseLv, int scaleNum = 5, int scaleDen = 3)
        static MobSpawn GetHouseMob(string species, string tactic)
        static MobSpawn GetBossMob(string species, string ability, string move1, string move2, string move3, string move4, string item, Loc loc, int baseLv = 3, int scaleNum = 4, int scaleDen = 3)
        static MobSpawn GetBossMob(MonsterID id, string ability, string move1, string move2, string move3, string move4, string item, Loc loc, int baseLv = 3, int scaleNum = 4, int scaleDen = 3)
        static MobSpawn GetShopMob(string species, string ability, string move1, string move2, string move3, string move4, string[] items, int keeperId, string tactic = "shopkeeper")
        static ConnectGridBranchStep<MapGenContext> CreateGenericConnect(int rate, int turnBias)
        static ConnectBranchStep<ListMapGenContext> CreateGenericListConnect(int rate, int turnBias)
        static string[] ItemArray(params IEnumerable<string>[] iters)
```

### DataGenerator/Data/Zones/ZoneInfoOptional.cs
- Summary: Model

*Code excerpt*

```
namespace DataGenerator.Data
    public partial class ZoneInfo
        static void FillBrambleWoods(ZoneData zone, bool translate)
        static void FillFaultlineRidge(ZoneData zone, bool translate)
        static void FillFertileValley(ZoneData zone, bool translate)
        static void FillDepletedBasin(ZoneData zone, bool translate)
                        else if (ii < max_floors - 1)
        static void FillLavaFloeIsland(ZoneData zone, bool translate)
        static void FillVeiledRidge(ZoneData zone, bool translate)
                    else if (ii < 8)
                    else if (ii >= 8 && ii < 12)
                        else if (ii >= 8 && ii < 12)
        static void FillOvergrownWilds(ZoneData zone, bool translate)
                    else if (ii < 8)
                    else if (ii < 8)
        static void FillTricksterWoods(ZoneData zone, bool translate)
        static void FillMoonlitCourtyard(ZoneData zone, bool translate)
                        else if (ii > 7)
                        else if (ii < 10)
                        else if (ii < 5)
        static void FillForsakenDesert(ZoneData zone)
                    else if (ii < 3)
                    else if (ii == 1)
                    else if (ii == 2)
                        else if (ii == 1)
                            else if (ii < 2)
                    else if (ii == 2)
                    else if (ii == 3)
                            else if (ii == 2)
        static void FillCastawayCave(ZoneData zone)
                    else if (ii < 10)
                    else if (ii < 6)
                        else if (ii < 6)
                        else if (ii < 10)
        static void FillSleepingCaldera(ZoneData zone)
                    else if (ii < soft_max - 1)
                    else if (ii < soft_max)
                    else if (ii < 6)
                        else if (ii < soft_max - 1)
                        else if (ii == soft_max - 1)
                        else if (ii < soft_max - 1)
                        else if (ii == soft_max - 1)
                        else if (ii == soft_max - 1)
                        else if (ii >= 10)
                        else if (ii < soft_max)
        static void FillAmbushForest(ZoneData zone, bool translate)
                    else if (ii < 16)
                    else if (ii < 8)
                    else if (ii < 16)
                    else if (ii < 8)
                    else if (ii < 16)
                    else if (ii < 8)
                    else if (ii < 12)
                    else if (ii < 16)
        static void FillTreacherousMountain(ZoneData zone, bool translate)
                    else if (ii < 16)
                    else if (ii < 16)
                    else if (ii < 8)
                    else if (ii < 12)
                    else if (ii < 16)
                    else if (ii < 16)
                    else if (ii < 8)
                    else if (ii < 12)
                    else if (ii < 16)
        static void FillBarrenTundra(ZoneData zone, bool translate)
                        else if (ii < 10)
                        else if (ii < 20)
                        else if (ii % 2 == 0)
                        else if (ii < 20)
                        else if (ii < 20)
```

### DataGenerator/Data/Zones/MapInfo.cs
- Summary: Model | [filesystem]

*Code excerpt*

```
namespace DataGenerator.Data
    public class MapInfo
        public static string[] MapNames = { "test_grounds", "base_camp", "base_camp_2", "forest_camp", "cliff_camp",
        public static void AddMapData()
        public static void AddMapData(string name)
        private static void SetObstacle(Map map, int xx, int yy, string val)
        private static void SetObstacle(GroundMap map, int xx, int yy, uint val)
        public static Map GetMapData(string name)
                        else if (yy == 3)
                        else if (yy == 4)
                        else if (yy == 5)
                        else if (yy == 6)
                        else if (yy == 7)
                        else if (yy == 8)
                        else if (yy == 9)
                        else if (yy == 10)
                        else if (yy == 11)
                        else if (yy == 12)
                        else if (yy == 13)
                        else if (yy == 14)
                        else if (yy == 15)
                        else if (yy == 16)
                        else if (yy == 17)
                        else if (yy == 18)
                        else if (yy == 19)
                        else if (yy >= 20)
            else if (name == MapNames[6])
            else if (name == MapNames[7])
                        else if (yy >= 17 && (xx < 7 || xx >= 18))
                        else if (yy >= 14 && (xx < 6 || xx >= 19))
                        else if (yy >= 10 && (xx < 5 || xx >= 20))
                        else if (yy >= 8 && (xx < 3 || xx >= 22))
                        else if (yy <= 4)
                        else if (yy == 5)
                        else if (yy == 6)
                        else if (yy <= 8)
                        else if (yy == 9)
                        else if (yy == 10)
                        else if (yy <= 13)
                        else if (yy <= 17)
                        else if (yy <= 20)
                        else if (yy < 26)
                        else if (yy == 26)
            else if (name == MapNames[8])
            else if (map.Name.DefaultText != "")
        public static void AddGroundData()
        public static void AddGroundData(string name)
        public static GroundMap GetGroundData(string name)
                        else if (yy < 16)
                        else if (yy < 17)
                        else if (yy < 18)
                        else if (yy < 19)
                        else if (yy < 20)
                        else if (yy < 21)
                        else if (yy < 22)
                        else if (yy < 24)
                        else if (yy < 25)
                        else if (yy < 28)
                        else if (yy < 43)
                        else if (yy < 48)
                        else if (yy < 55)
                        else if (yy < 56)
                        else if (yy < 57)
            else if (name == MapNames[1])
                            else if (yy < 20 && xx > 8 && xx < 12)
                        else if (yy < 4)
                        else if (yy < 25)
                        else if (yy < 26)
                        else if (yy < 27)
                        else if (yy < 28)
                        else if (yy < 29)
                        else if (yy < 30)
                        else if (yy < 31)
                        else if (yy < 35)
                        else if (yy < 36)
                        else if (yy < 37)
                        else if (yy < 38)
                        else if (yy < 43)
                        else if (yy < 46)
                        else if (yy < 52)
                        else if (yy < 54)
                        else if (yy < 59)
            else if (name == MapNames[2])
                        else if (yy == 1)
                        else if (yy == 2)
                        else if (yy == 3)
                        else if (yy == 4)
                        else if (yy == 5)
                        else if (yy == 6)
                        else if (yy == 7)
                        else if (yy == 8)
                        else if (yy == 9)
                        else if (yy == 10)
                        else if (yy == 11)
                        else if (yy == 12)
                        else if (yy == 13)
                        else if (yy == 14)
                        else if (yy == 15)
                        else if (yy == 16)
                        else if (yy == 17)
                        else if (yy == 18)
                        else if (yy == 19)
                        else if (yy == 20)
                        else if (yy == 21)
                        else if (yy == 22)
                        else if (yy == 23)
                        else if (yy == 24)
                        else if (yy == 25)
                        else if (yy == 26)
                        else if (yy == 27)
                        else if (yy == 28)
                        else if (yy == 29)
                        else if (yy == 30)
                        else if (yy == 31)
                        else if (yy == 32)
                        else if (yy == 33)
                        else if (yy == 34)
                        else if (yy == 35)
                        else if (yy == 36)
                        else if (yy == 37)
                        else if (yy == 38)
                        else if (yy == 39)
                        else if (yy == 40)
                        else if (yy == 41)
                        else if (yy == 42)
                        else if (yy == 43)
                        else if (yy == 44)
                        else if (yy == 45)
                        else if (yy == 46)
                        else if (yy == 47)
                        else if (yy == 48)
                        else if (yy == 49)
                        else if (yy == 50)
                        else if (yy == 51)
                        else if (yy == 52)
                        else if (yy == 53)
                        else if (yy == 54)
                        else if (yy == 55)
                        else if (yy == 56)
                        else if (yy == 57)
                        else if (yy == 58)
                        else if (yy == 59)
                        else if (yy == 60)
                        else if (yy == 61)
                        else if (yy == 62)
                        else if (yy == 63)
                        else if (yy == 64)
                        else if (yy == 65)
                        else if (yy == 66)
                        else if (yy == 67)
                        else if (yy == 68)
                        else if (yy == 69)
                        else if (yy == 70)
                        else if (yy == 71)
                        else if (yy == 72)
                        else if (yy == 73)
                        else if (yy == 74)
                        else if (yy == 75)
                        else if (yy == 76)
                        else if (yy == 77)
                        else if (yy == 78)
                        else if (yy == 79)
                        else if (yy == 80)
                        else if (yy == 81)
                        else if (yy == 82)
                        else if (yy == 83)
                        else if (yy == 84)
                        else if (yy == 85)
                        else if (yy == 86)
            else if (name == MapNames[3])
                        else if (yy == 7)
                        else if (yy == 8)
                        else if (yy == 9)
                        else if (yy == 10)
                        else if (yy == 11)
                        else if (yy == 12)
                        else if (yy == 13)
                        else if (yy == 14)
                        else if (yy == 15)
                        else if (yy == 16)
                        else if (yy == 17)
                        else if (yy == 18)
                        else if (yy == 19)
                        else if (yy == 20)
                        else if (yy == 21)
                        else if (yy == 22)
                        else if (yy == 23)
                        else if (yy == 24)
                        else if (yy == 25)
                        else if (yy == 26)
                        else if (yy == 27)
                        else if (yy == 28)
                        else if (yy == 29)
                        else if (yy == 30)
                        else if (yy == 31)
                        else if (yy == 32)
                        else if (yy == 33)
                        else if (yy == 34)
                        else if (yy == 35)
                        else if (yy == 36)
                        else if (yy == 37)
                        else if (yy == 38)
                        else if (yy == 39)
                        else if (yy == 40)
                        else if (yy == 41)
                        else if (yy == 42)
                        else if (yy == 43)
                        else if (yy == 44)
                        else if (yy == 45)
                        else if (yy == 46)
                        else if (yy == 47)
                        else if (yy == 48)
                        else if (yy == 49)
                        else if (yy == 50)
                        else if (yy == 51)
                        else if (yy == 52)
                        else if (yy == 53)
                        else if (yy == 54)
                        else if (yy == 55)
                        else if (yy == 56)
                        else if (yy == 57)
                        else if (yy == 58)
                        else if (yy == 59)
                        else if (yy == 60)
                        else if (yy >= 61)
            else if (name == MapNames[4])
                        else if (yy == 17)
                        else if (yy == 18)
                        else if (yy == 19)
                        else if (yy == 20)
                        else if (yy == 21)
                        else if (yy == 22)
                        else if (yy == 23)
                        else if (yy == 24)
                        else if (yy == 25)
                        else if (yy == 26)
                        else if (yy == 27)
                        else if (yy == 44)
                        else if (yy == 45)
                        else if (yy == 46)
                        else if (yy == 47)
                        else if (yy == 48)
                        else if (yy == 49)
                        else if (yy == 50)
                        else if (yy == 51)
                        else if (yy == 52)
                        else if (yy == 53)
                        else if (yy == 54)
                        else if (yy == 55)
                        else if (yy == 56)
                        else if (yy == 57)
                        else if (yy == 58)
                        else if (yy == 59)
                        else if (yy > 59)
            else if (name == MapNames[5])
                        else if (yy == 18)
                        else if (yy == 19)
                        else if (yy == 20)
                        else if (yy == 21)
                        else if (yy == 22)
                        else if (yy == 23)
                        else if (yy == 24)
                        else if (yy == 25)
                        else if (yy == 26)
                        else if (yy == 27)
                        else if (yy == 28)
                        else if (yy == 29)
                        else if (yy == 30)
                        else if (yy == 31)
                        else if (yy == 32)
                        else if (yy == 33)
                        else if (yy == 34)
                        else if (yy == 35)
                        else if (yy == 36)
                        else if (yy == 37)
                        else if (yy == 38)
                        else if (yy == 39)
                        else if (yy == 40)
                        else if (yy == 41)
                        else if (yy == 42)
                        else if (yy == 43)
                        else if (yy == 44)
                        else if (yy == 45)
                        else if (yy == 46)
                        else if (yy == 52)
                        else if (yy == 53)
                        else if (yy == 54)
                        else if (yy == 55)
                        else if (yy == 56)
                        else if (yy == 57)
                        else if (yy == 58)
                        else if (yy == 59)
                        else if (yy == 60)
                        else if (yy == 61)
                        else if (yy == 62)
                        else if (yy == 63)
                        else if (yy == 64)
                        else if (yy == 65)
                        else if (yy >= 66)
            else if (name == MapNames[6])
                        else if (yy < 16)
                        else if (yy < 17)
                        else if (yy < 18)
                        else if (yy < 19)
                        else if (yy < 20)
                        else if (yy < 21)
                        else if (yy < 22)
                        else if (yy < 24)
                        else if (yy < 25)
                        else if (yy < 28)
                        else if (yy < 43)
                        else if (yy < 48)
                        else if (yy < 55)
                        else if (yy < 56)
                        else if (yy < 57)
            else if (name == MapNames[7])
                        else if (yy >= 17 && (xx < 7 || xx >= 18))
                        else if (yy >= 14 && (xx < 6 || xx >= 19))
                        else if (yy >= 10 && (xx < 5 || xx >= 20))
                        else if (yy >= 8 && (xx < 3 || xx >= 22))
                        else if (yy == 1)
                        else if (yy == 2)
                        else if (yy == 3)
                        else if (yy == 4)
                        else if (yy == 5)
                        else if (yy == 6)
                        else if (yy == 7)
                        else if (yy == 8)
                        else if (yy == 9)
                        else if (yy == 10)
                        else if (yy == 11)
                        else if (yy == 12)
                        else if (yy == 13)
                        else if (yy == 14)
                        else if (yy == 15)
                        else if (yy == 16)
                        else if (yy == 17)
                        else if (yy == 18)
                        else if (yy == 19)
                        else if (yy == 20)
                        else if (yy == 21)
                        else if (yy == 22)
                        else if (yy == 23)
                        else if (yy == 24)
                        else if (yy == 25)
                        else if (yy == 26)
                        else if (yy == 27)
                        else if (yy == 28)
                        else if (yy == 29)
                        else if (yy == 30)
                        else if (yy == 31)
                        else if (yy == 32)
                        else if (yy == 33)
                        else if (yy == 34)
                        else if (yy == 35)
                        else if (yy == 36)
                        else if (yy == 37)
                        else if (yy == 38)
                        else if (yy == 39)
                        else if (yy == 40)
                        else if (yy == 41)
                        else if (yy == 42)
                        else if (yy == 43)
                        else if (yy == 44)
                        else if (yy == 45)
                        else if (yy == 46)
                        else if (yy == 47)
                        else if (yy == 48)
                        else if (yy == 49)
                        else if (yy == 50)
                        else if (yy == 51)
                        else if (yy == 52)
                        else if (yy == 53)
                        else if (yy == 54)
                        else if (yy == 55)
                        else if (yy == 56)
                        else if (yy == 57)
                        else if (yy == 58)
                        else if (yy == 59)
                        else if (yy == 60)
                        else if (yy == 61)
                        else if (yy == 62)
                        else if (yy == 63)
                        else if (yy == 64)
                        else if (yy == 65)
                        else if (yy == 66)
                        else if (yy == 67)
                        else if (yy == 68)
                        else if (yy == 69)
                        else if (yy == 70)
                        else if (yy == 71)
                        else if (yy == 72)
                        else if (yy == 73)
                        else if (yy == 74)
                        else if (yy == 75)
                        else if (yy == 76)
                        else if (yy == 77)
                        else if (yy == 78)
                        else if (yy == 79)
                        else if (yy == 80)
            else if (name == MapNames[8])
                        else if (yy == 16)
                        else if (yy == 17)
                        else if (yy == 18)
                        else if (yy == 19)
                        else if (yy == 20)
                        else if (yy == 21)
                        else if (yy == 22)
                        else if (yy == 23)
                        else if (yy == 24)
                        else if (yy == 25)
                        else if (yy == 26)
                        else if (yy == 27)
                        else if (yy == 28)
                        else if (yy == 29)
                        else if (yy == 30)
                        else if (yy == 31)
                        else if (yy == 32)
                        else if (yy == 33)
                        else if (yy >= 34)
            else if (name == MapNames[9])
                        else if (yy == 12)
                        else if (yy == 13)
                        else if (yy == 14)
                        else if (yy == 15)
                        else if (yy == 16)
                        else if (yy == 17)
                        else if (yy == 18)
                        else if (yy == 19)
                        else if (yy == 20)
                        else if (yy == 21)
                        else if (yy == 22)
                        else if (yy == 23)
                        else if (yy == 24)
                        else if (yy == 25)
                        else if (yy == 26)
                        else if (yy == 27)
                        else if (yy == 28)
                        else if (yy == 29)
                        else if (yy == 30)
                        else if (yy == 31)
                        else if (yy == 32)
                        else if (yy == 33)
                        else if (yy == 34)
                        else if (yy == 35)
                        else if (yy == 36)
                        else if (yy == 37)
                        else if (yy == 38)
                        else if (yy == 39)
                        else if (yy == 40)
                        else if (yy == 41)
                        else if (yy == 42)
                        else if (yy == 43)
                        else if (yy == 44)
                        else if (yy == 45)
                        else if (yy == 46)
                        else if (yy == 47)
                        else if (yy == 48)
                        else if (yy == 49)
                        else if (yy == 50)
                        else if (yy == 51)
                        else if (yy == 52)
                        else if (yy == 53)
                        else if (yy == 54)
                        else if (yy == 55)
                        else if (yy == 56)
                        else if (yy == 57)
                        else if (yy == 58)
                        else if (yy == 59)
                        else if (yy == 60)
                        else if (yy == 61)
                        else if (yy == 62)
                        else if (yy == 63)
                        else if (yy == 64)
                        else if (yy == 65)
                        else if (yy == 66)
                        else if (yy == 67)
                        else if (yy == 68)
                        else if (yy == 69)
                        else if (yy == 70)
                        else if (yy == 71)
            else if (name == MapNames[10])
                        else if (yy == 15)
                        else if (yy == 16)
                        else if (yy == 17)
                        else if (yy == 18)
                        else if (yy == 19)
                        else if (yy == 20)
                        else if (yy == 21)
                        else if (yy == 22)
                        else if (yy == 23)
                        else if (yy == 24)
                        else if (yy == 25)
                        else if (yy == 26)
                        else if (yy == 27)
                        else if (yy == 28)
                        else if (yy == 29)
                        else if (yy == 30)
                        else if (yy == 31)
                        else if (yy == 32)
                        else if (yy == 33)
                        else if (yy == 34)
                        else if (yy == 35)
                        else if (yy == 36)
                        else if (yy == 37)
                        else if (yy == 38)
            else if (name == MapNames[11])
                        else if (yy == 38)
                        else if (yy == 39)
                        else if (yy == 40)
                        else if (yy == 41)
                        else if (yy == 42)
                        else if (yy == 43)
                        else if (yy == 44)
                        else if (yy == 45)
                        else if (yy == 46)
                        else if (yy == 47)
                        else if (yy == 48)
                        else if (yy == 49)
                        else if (yy == 50)
                        else if (yy == 51)
                        else if (yy == 52)
                        else if (yy == 53)
                        else if (yy == 54)
                        else if (yy == 55)
                        else if (yy == 56)
                        else if (yy == 57)
                        else if (yy == 58)
                        else if (yy == 59)
                        else if (yy == 60)
                        else if (yy == 61)
                        else if (yy == 62)
                        else if (yy == 63)
                        else if (yy == 64)
                        else if (yy == 65)
                        else if (yy == 66)
                        else if (yy == 67)
                        else if (yy == 68)
                        else if (yy == 69)
                        else if (yy == 70)
                        else if (yy == 71)
                        else if (yy == 72)
                        else if (yy == 73)
                        else if (yy == 74)
            else if (name == MapNames[12])
                        else if (yy == 16)
                        else if (yy == 17)
                        else if (yy == 18)
                        else if (yy == 19)
                        else if (yy == 20)
                        else if (yy == 21)
                        else if (yy == 22)
                        else if (yy == 23)
                        else if (yy == 24)
                        else if (yy == 25)
                        else if (yy == 26)
                        else if (yy == 27)
                        else if (yy == 28)
                        else if (yy == 29)
                        else if (yy == 30)
                        else if (yy == 31)
                        else if (yy == 32)
                        else if (yy == 33)
                        else if (yy == 34)
                        else if (yy == 35)
                        else if (yy == 36)
                        else if (yy == 37)
                        else if (yy == 38)
            else if (map.Name.DefaultText != "")
        static GroundSpawner CreateAssemblySpawner(int index, Loc loc, Dir8 dir)
        static GroundSpawner CreateTeamSpawner(int index, Loc loc, Dir8 dir)
```

### DataGenerator/Data/Zones/ZoneInfo.cs
- Summary: Model

*Code excerpt*

```
namespace DataGenerator.Data
    public partial class ZoneInfo
        public const int MAX_ZONES = 55;
        public static void AddZoneData(bool translate, params int[] zonesToAdd)
        public static ZoneData GetZoneData(int index, bool translate)
            else if (index == 1)
            else if (index == 2)
            else if (index == 3)
            else if (index == 4)
                        else if (ii < 6)
            else if (index == 5)
                            else if (ii < 10)
            else if (index == 6)
            else if (index == 7)
                        else if (ii < 16)
                        else if (ii < 20)
                        else if (ii < 12)
                        else if (ii < 20)
            else if (index == 8)
            else if (index == 9)
            else if (index == 10)
            else if (index == 11)
            else if (index == 12)
            else if (index == 13)
            else if (index == 14)
            else if (index == 15)
            else if (index == 16)
            else if (index == 17)
                        else if (ii < 11)
                        else if (ii < 11)
                        else if (ii < 11)
                        else if (ii < 11)
            else if (index == 18)
            else if (index == 19)
            else if (index == 20)
            else if (index == 21)
            else if (index == 22)
            else if (index == 23)
            else if (index == 24)
            else if (index == 25)
            else if (index == 30)
            else if (index == 31)
            else if (index == 32)
            else if (index == 33)
            else if (index == 34)
            else if (index == 35)
            else if (index == 36)
            else if (index == 37)
            else if (index == 38)
            else if (index == 39)
            else if (index == 40)
            else if (index == 41)
            else if (index == 42)
            else if (index == 43)
            else if (index == 44)
            else if (index == 45)
            else if (index == 46)
            else if (index == 47)
            else if (index == 48)
            else if (index == 49)
            else if (index == 50)
            else if (index == 51)
            else if (index == 52)
            else if (index == 53)
            else if (index == 54)
            else if (zone.Name.DefaultText != "")
```

### DataGenerator/Data/Zones/ZoneInfoChallenge.cs
- Summary: Model

*Code excerpt*

```
namespace DataGenerator.Data
    public partial class ZoneInfo
        static void FillTinyTunnel(ZoneData zone, bool translate)
                        else if (ii < 4)
                        else if (ii < 6)
                            else if (ii < 4)
        static void FillGeodeCrevice(ZoneData zone, bool translate)
                        else if (ii < 8)
                        else if (ii < 8)
                        else if (ii >= 8)
                        else if (ii < 8)
                        else if (ii < 20)
                        else if (ii < 8)
        static void FillWaywardWetlands(ZoneData zone, bool translate)
                        else if (ii < 12)
                        else if (ii < 8)
                        else if (ii < 12)
                            else if (ii < 4)
                            else if (ii < 8)
                            else if (ii < 12)
                            else if (ii < 8)
                            else if (ii < 8)
                            else if (ii < 10)
                            else if (ii < 12)
                            else if (ii < 14)
                            else if (ii < 8)
                            else if (ii < 12)
        static void FillSicklyHollow(ZoneData zone, bool translate)
                    else if (ii < 10)
                    else if (ii < 10)
        static void FillEnergyGarden(ZoneData zone, bool translate)
        static void FillRelicTower(ZoneData zone, bool translate)
```

### DataGenerator/Data/Zones/ZoneInfoRogue.cs
- Summary: Model

*Code excerpt*

```
namespace DataGenerator.Data
    public partial class ZoneInfo
        static void FillGuildmaster(ZoneData zone)
                else if (ii < 9)
                else if (ii < 14)
                else if (ii < 19)
                else if (ii < 24)
                else if (ii < 26)
                else if (ii < 5)
                else if (ii < 9)
                else if (ii < 11)
                else if (ii < 14)
                else if (ii < 17)
                else if (ii < 19)
                else if (ii < 21)
                else if (ii < 24)
                else if (ii < 8)
                else if (ii < 10)
                else if (ii < 12)
                else if (ii < 14)
                else if (ii < 15)
                else if (ii < 16)
                else if (ii < 18)
                else if (ii < 19)
                else if (ii < 20)
                else if (ii < 23)
                else if (ii < 24)
                else if (ii < 26)
                else if (ii < 27)
                else if (ii < 28)
                else if (ii < 29)
                else if (ii < 5)
                else if (ii < 9)
                else if (ii < 11)
                else if (ii < 13)
                else if (ii < 19)
                else if (ii < 21)
                else if (ii < 18)
                else if (ii < 15)
                else if (ii < 20)
                else if (ii < 25)
                else if (ii < 10)
                else if (ii < 20)
                else if (ii < 10)
                else if (ii < 16)
                else if (ii < 20)
                else if (ii < 27)
                else if (ii < 16)
                else if (ii < 20)
                else if (ii < 27)
                else if (ii < 9)
                else if (ii < 13)
                else if (ii < 19)
                else if (ii < 22)
                else if (ii < 24)
                else if (ii < 27)
        static void FillSecretGarden(ZoneData zone)
                else if (ii <= 12)
                else if (ii <= 16)
                else if (ii <= 20)
                else if (ii <= 27)
                else if (ii <= 34)
                else if (ii <= 10)
                else if (ii <= 24)
                else if (ii < 14)
                else if (ii < 18)
                else if (ii < 20)
                else if (ii < 28)
                else if (ii <= 12)
                else if (ii <= 16)
                else if (ii <= 20)
                else if (ii <= 24)
                else if (ii <= 27)
                else if (ii <= 34)
                else if (ii <= 8)
                else if (ii <= 10)
                else if (ii <= 12)
                else if (ii <= 16)
                else if (ii <= 20)
                else if (ii <= 27)
                else if (ii <= 34)
                else if (ii <= 20)
                else if (ii <= 34)
                else if (ii <= 16)
                else if (ii <= 20)
                else if (ii <= 24)
                else if (ii <= 12)
                else if (ii <= 20)
                else if (ii <= 16)
                else if (ii <= 20)
                else if (ii <= 27)
                else if (ii <= 16)
                else if (ii <= 20)
                else if (ii <= 27)
                else if (ii <= 8)
                else if (ii <= 12)
                else if (ii <= 16)
                else if (ii <= 20)
                else if (ii <= 24)
                else if (ii <= 27)
                    else if (ii <= 34)
                    else if (ii < 39)
        static void FillCaveOfWhispers(ZoneData zone)
                else if (ii < 12)
                else if (ii < 4)
                else if (ii < 6)
                else if (ii < 8)
                else if (ii < 10)
                else if (ii < 12)
        static void FillPrismIsles(ZoneData zone)
        static void FillLabyrinthOfTheLost(ZoneData zone)
```

### DataGenerator/Data/Zones/ZoneInfoPostgame.cs
- Summary: Model

*Code excerpt*

```
namespace DataGenerator.Data
    public partial class ZoneInfo
        static void FillSacredTower(ZoneData zone, bool translate)
                        else if (ii < 20)
                        else if (ii < 30)
                        else if (ii < 40)
                        else if (ii < 50)
                        else if (ii < 60)
        static void AddUnchartedExitStep<T>(MapGen<T> layout, SegLoc dest)
        static void AddUnchartedSideExitStep<T>(MapGen<T> layout, SegLoc dest)
        static void FillUnchartedWaters(ZoneData zone, bool translate)
        static void FillInscribedCave(ZoneData zone, bool translate)
        static void FillRoyalHalls(ZoneData zone, bool translate)
        static void FillCaveOfSolace(ZoneData zone, bool translate)
                    else if (ii < 16)
        static void FillTheSky(ZoneData zone, bool translate)
        static void FillTheAbyss(ZoneData zone, bool translate)
                    else if (ii < 20)
                    else if (ii < 30)
                    else if (ii < 40)
                    else if (ii < 50)
                    else if (ii < 60)
                    else if (ii < 70)
                    else if (ii < 80)
                    else if (ii < 90)
                    else if (ii < 10)
                    else if (ii < 20)
                    else if (ii < 30)
                    else if (ii < 40)
                    else if (ii < 50)
                    else if (ii < 60)
                    else if (ii < 70)
                    else if (ii < 80)
                    else if (ii < 90)
        static void FillNeverEndingTale(ZoneData zone, bool translate)
```

### DataGenerator/Data/Zones/ZoneInfoTables.cs
- Summary: Utility

*Code excerpt*

```
namespace DataGenerator.Data
    public partial class ZoneInfo
        public enum DungeonStage
        static MobSpawnStep<MapGenContext> GetUnownSpawns(string unown, int level, bool unrecruitable)
                else if (unown[ii] == '?')
        static PlaceRandomMobsStep<MapGenContext> GetSingleSelectableSpawn(TeamMemberSpawn teamSpawn)
        static IFloorGen getSecretRoom(bool translate, string map_type, int moveBack, string wall, string floor, string water, string grass, string element, DungeonStage gamePhase, DungeonAccessibility access, SpawnList<TeamMemberSpawn> enemies, params Loc[] locs)
        public enum MysteryRoomType
        static IFloorGen getMysteryRoom(bool translate, int zoneLevel, string unownSpawn, DungeonStage stage, MysteryRoomType map_type, int moveBack, bool unrecruitable, bool noExp, params MobSpawn[] chaserMobs)
                else if (stage == DungeonStage.PostGame)
        static RoomGen<T> getBossRoomGen<T>(string id, int baseLv = 3, int scaleNum = 4, int scaleDen = 3, int scaleStartLv = 1) where T : ListMapGenContext
        static RoomGen<T> getBossRoomGenOld<T>(string id, int baseLv = 3, int scaleNum = 4, int scaleDen = 3) where T : ListMapGenContext
        static AddBossRoomStep<T> getBossRoomStep<T>(string id, int bossIndex = 0, int baseLv = 3, int scaleNum = 4, int scaleDen = 3, int scaleStartLv = 1) where T : ListMapGenContext
        public enum DungeonAccessibility
        static void PopulateSecretRoomItems(SpawnList<IStepSpawner<MapLoadContext, MapItem>> spawnStep, DungeonStage gamePhase, DungeonAccessibility access)
        static void PopulateVaultItems(SpreadVaultZoneStep vaultChanceZoneStep, DungeonStage gamePhase, DungeonAccessibility access, int max_floors, bool locked, bool secretRoom = false)
        static void PopulateFOEItems(SpreadVaultZoneStep vaultChanceZoneStep, DungeonStage gamePhase, DungeonAccessibility access, int max_floors)
                    else if (gamePhase == DungeonStage.Advanced)
        static void PopulateBossItems(SpreadBossZoneStep bossChanceZoneStep, DungeonStage gamePhase, DungeonAccessibility access, int max_floors)
        static void PopulateChestItems(SpreadHouseZoneStep chestChanceZoneStep, DungeonStage gamePhase, DungeonAccessibility access, bool ambush, int max_floors)
                    else if (gamePhase == DungeonStage.Intermediate || gamePhase == DungeonStage.Advanced)
        static void PopulateHouseItems(SpreadHouseZoneStep monsterChanceZoneStep, DungeonStage gamePhase, DungeonAccessibility access, int max_floors)
            else if (gamePhase == DungeonStage.Intermediate && access == DungeonAccessibility.MainPath)
            else if (gamePhase >= DungeonStage.Advanced)
        static void PopulateHallItems(SpreadHouseZoneStep monsterChanceZoneStep, DungeonStage gamePhase, DungeonAccessibility access, int max_floors)
            else if (gamePhase >= DungeonStage.Advanced)
        public enum DungeonEnvironment
        static void PopulateWallItems(SpawnList<MapItem> wallSpawns, DungeonStage gamePhase, DungeonEnvironment environment)
            else if (environment == DungeonEnvironment.Forest)
        public enum ShopType
        static void PopulateShopItems<T>(ShopStep<T> zoneStep, DungeonStage gamePhase, DungeonAccessibility access, ShopType hop) where T : ListMapGenContext
```

### DataGenerator/Data/Zones/ZoneInfoLists.cs
- Summary: Model | [filesystem]

*Code excerpt*

```
namespace DataGenerator.Data
    public partial class ZoneInfo
        private static Dictionary<string, LocalText> specialRows;
        public static void InitStringsAll()
        static IEnumerable<string> IterateGummis(bool wonder)
        static IEnumerable<string> IterateXItems()
        static IEnumerable<string> IteratePinchBerries()
        static IEnumerable<string> IterateVitamins()
        static IEnumerable<string> IterateTypeBerries()
        static IEnumerable<string> IterateApricorns(bool plain)
        static IEnumerable<string> IterateSilks()
        public static IEnumerable<string> IterateLegendaries(bool subLegend = true, bool oddLegend = true, bool boxLegend = true, bool mythical = true)
        private static IEnumerable<string> IterateSubLegendItems()
        public enum EvoClass
        public static IEnumerable<string> IterateEvoItems(EvoClass evoClass)
        public enum TMClass
        public static IEnumerable<string> IterateTMs(TMClass tmClass)
        public enum TMDistroClass
        static IEnumerable<string> IterateDistroTMs(TMDistroClass tmClass)
        public static int getTMPrice(string tm_id)
        static IEnumerable<string> IterateTypeBoosters()
        static IEnumerable<string> IterateTypePlates()
        static IEnumerable<string> IterateManmades()
        static IEnumerable<string> IterateMachines()
        public static void CreateContentLists()
```

### DataGenerator/Dev/WikiUtils.cs
- Summary: Model | [filesystem, state_mutation]

*Code excerpt*

```
namespace DataGenerator.Dev
    public static class WikiUtils
        private const int TOTAL_CHUNKS = 60;
        public static void DeleteWiki()
        private static bool WriteToWiki(string name, string content)
        private static bool hasUnown(string input)
        private static string substituteUnown(string input)
        public static void PrintItemWiki()
        public static void PrintAbilityWiki()
        public static void PrintMonsterWiki()
        public static Dictionary<string, string> PrintEncounterWiki()
                                else if (tag == "EVOLVE")
                                else if (encounter.StructID.ID == -1)
                            else if (starter && encounterMsg.Count == 0)
        public static void PrintMonsterFamilyWiki()
        public static List<MonsterFormData> EvaluateMonsterEvolution(MonsterData startingMonster, int baseForm, List<PromoteBranch> evolutionBranches)
        public static bool EvaluateCosmeticForm(MonsterData evaluatedMonster, int evaluatedFormIndex, int baseFormIndex = 0)
        public static void PrintMoveWiki()
                    else if (range_string.StartsWith(target_string + " in "))
                        else if (battleEvent is RemoveTrapEvent)
                        else if (battleEvent is RemoveTerrainStateEvent)
                                else if (state.FullType == typeof(WaterTerrainState))
                                else if (state.FullType == typeof(LavaTerrainState))
                                else if (state.FullType == typeof(AbyssTerrainState))
                                else if (state.FullType == typeof(FoliageTerrainState))
                        else if (battleEvent is ShatterTerrainEvent)
        public static void PrintDungeonEncounterWiki()
                    else if (currentSegment is SingularSegment)
                        else if (x.endFloor != y.endFloor)
                        else if (x.minLevel != y.minLevel)
                        else if (x.endFloor != y.endFloor)
                        else if (x.minLevel != y.minLevel)
        public struct DungeonSpawnData()
            public string spawnName;
            public int minLevel;
            public int maxLevel;
            public bool levelCanBeIncreased;
            public int startFloor;
            public int endFloor;
            public bool isBasement;
            public string spawnIntrinsic;
            public List<string> specifiedSkillsList = new List<string>();
            public List<string> extraFeatures = new List<string>();
            public bool isDuplicate = false;
            public void setDuplicate(bool isDupe)
            public bool Equals(DungeonSpawnData otherEntry)
            public override string ToString()
        public struct StaticSpawnData()
            public string spawnName;
            public int level;
            public int gender = -1;
            private static string[] genderStrings = ["Genderless", "Male", "Female"];
            public string spawnIntrinsic;
            public List<string> specifiedSkillsList = new List<string>();
            public List<string> extraFeatures = new List<string>();
            public bool isDuplicate = false;
            public void setDuplicate(bool isDupe)
            public bool Equals(StaticSpawnData otherEntry)
            public override string ToString()
        public static void RetrieveGenSteps<T>(PriorityList<IGenStep> genStepList, MapGen<T> currentGen) where T : BaseMapGenContext
        public static List<DungeonSpawnData> EvaluateMobSpawnStep(IPlaceMobsStep evaluatedStep)
                else if (evaluatedStep is IPlaceDisconnectedMobsStep)
                    else if (currentTileString.Contains("Abyss"))
                    else if (currentTileString.Contains("Blocked"))
                    else if (currentTileString.Contains("Water"))
                    else if (currentTileString.Contains("Lava"))
                else if (loopedTeamSpawner.Picker is PoolTeamSpawner)
        public static DungeonSpawnData GetDungeonEncounterData(MobSpawn currentMob, TeamMemberSpawn currentSpawn = null, int minFloor = 0, int maxFloor = 0, string[] addedFeatures = null, bool isBasementFloor = false)
```

### DataGenerator/Dev/Localization.cs
- Summary: Model | [filesystem]

*Code excerpt*

```
namespace DataGenerator.Dev
    public static class Localization
        public static void PrintExclusiveNameStringTable()
        public static void PrintExclusiveDescStringTable()
        public static void PrintNamedStringTable(DataManager.DataType dataType, GetNamedData getData)
        public static void PrintDescribedStringTable(DataManager.DataType dataType, GetDescribedData getData)
        public static void PrintItemStringTable()
        public delegate IEntryData GetNamedData(string index);
        public delegate IDescribedData GetDescribedData(string index);
        private static void printNamedDataTable(string path, EntryDataIndex index, GetNamedData method)
        private static void printDescribedDataTable(string path, EntryDataIndex index, GetDescribedData method)
        public delegate IEntryData GetTitledData(string filename);
        public static void PrintTitledDataTable(string dir, string ext, GetTitledData method)
        public static void PrintZoneStringTable()
        private static void updateWorkingLists(Dictionary<string, (string, LocalText)> rows, List<string> orderedKeys, HashSet<string> languages, string key, string comment, LocalText val)
        private static void printLocalizationRows(string path, HashSet<string> languages, List<string> orderedKeys, Dictionary<string, (string, LocalText)> rows)
        public static void WriteTitledDataTable(string path, string ext, GetTitledData method)
        public static void WriteNamedDataTable(DataManager.DataType dataType)
        public static void CopyNamedData(DataManager.DataType dataType, string from, string to)
        public static void WriteDescribedDataTable(DataManager.DataType dataType)
        public static void WriteItemStringTable()
                else if (data.ItemStates.Contains<MaterialState>())
        public static void WriteZoneStringTable()
        public static Dictionary<string, LocalText> readLocalizationRows(string path)
```

## Supporting Modules

### Scripts/sheetMerge.py
- Summary: Model: open_sheet, close_sheet | [database, network, filesystem]
- Key symbols: `SheetMerge.open_sheet(self)`, `SheetMerge.close_sheet(self)`

*Code excerpt*

```python
import os
import shutil
import httplib2
import xml.etree.ElementTree as ET
import glob
import time
from apiclient import discovery
WAIT_TIME = 3
class SheetMerge:
    """A class for syncronizing the strings in the project files with the google doc spreadsheets."""
    def __init__(self, credentials, id, sheet_content_start):
        ...
    def open_sheet(self):
        ...
    def close_sheet(self):
        ...
    def _query_sheet(self, sheet_name):
        """Gets all data from a given google sheet, automatically figuring out height/width. Includes header row."""
        ...
    def _query_sheet_range(self, sheet_name, range_name, user_entered=False):
        """Gets all values from a given google sheet, automatically figuring out height/width. Includes header row."""
        ...
    def _query_txt(self, txt_path):
        """Gets all values from a pre-formatted txt file, separated by header and values."""
        ...
    def _query_resx(self, resx_path):
        """Gets all translation entries from a given resx file.  Only key, comments, and english."""
        ...
    def _write_sheet_table(self, sheet_name, table):
        """Takes the local array of values, and writes directly to the remote google sheet."""
        ...
    def _write_txt(self, txt_path, header_row, sheet):
        """Writes all translation entries to a pre-formatted txt file."""
        ...
    def _write_resx(self, resource, resx_path):
        """Takes the array of localization strings from google sheets, and writes it to a .resx file"""
        ...
```

### Scripts/doc_sync.py
- Summary: Model: convertToDocs, convert_to_link, convert_to_filename, convertClassesToWiki, main | [filesystem, state_mutation]
- Key symbols: `convertToDocs(node, backup_node, friendly_name)`, `convert_to_link(source_file)`, `convert_to_filename(main_out_file, source_file, split_format)`, `convertClassesToWiki(main_out_file, friendly_name, is_singleton, is_quick_reference, ...)`, `main()`

*Code excerpt*

```python
import os
import re
import json
import shutil
import yaml
import xml.etree.ElementTree as ET
import xml.dom.minidom as minidom
'''
def convertToDocs(node, backup_node, friendly_name):
    ...
def convert_to_link(source_file):
    ...
def convert_to_filename(main_out_file, source_file, split_format):
    ...
def convertClassesToWiki(main_out_file, friendly_name, is_singleton, is_quick_reference, classes, split_format, accepted_types):
    ...
def main():
    ...
```

### Scripts/talkGen.py
- Summary: Utility: merge_talk_text | [database, filesystem, state_mutation] | → 3 external calls
- Key symbols: `TalkGen.merge_talk_text(self, sheet_name, resx_path)`

*Code excerpt*

```python
import os
import httplib2
import xml.etree.ElementTree as ET
import glob
import time
from apiclient import discovery
from sheetMerge import SheetMerge
SHEET_CONTENT_START = 5
SPECIES_INDEX = 1
FORM_INDEX = 2
GENDER_INDEX = 3
TALK_INDEX = 4
class TalkGen((SheetMerge)):
    """A class for syncronizing the strings in the project files with the google doc spreadsheets containing translations."""
    def __init__(self, credentials, id):
        ...
    def merge_talk_text(self, sheet_name, resx_path):
        """Merges together the project's hardcoded strings (such as menu text) with the remote google sheet. Writes back to both of them."""
        ...
    def _merge_sheet_resource(self, sheet, resource):
        """Takes the array of talk strings from google sheets, and merges it with the array of strings from the local copy. Returns an output array"""
        ...
```

### Scripts/TrackerUtils.py
- Summary: Utility: getCreditEntries, getFileCredits, appendCredits, getDict, getDict | [database, network, filesystem]
- Key symbols: `getCreditEntries(path)`, `getFileCredits(path)`, `appendCredits(path, id, diff)`, `TrackerNode.getDict(self)`, `CreditNode.getDict(self)`, `CreditNode.loadNameFile(name_path)`

*Code excerpt*

```python
import sys
import os
import re
import shutil
import math
import struct
import glob
import time
import urllib
import urllib.request
from PIL import Image, ImageDraw, ImageFont
import datetime
import json
from io import BytesIO
import zipfile
import xml.etree.ElementTree as ET
import xml.dom.minidom as minidom
import utils as exUtils
import Constants
MAX_SECONDARY_CREDIT = 2
PHASE_INCOMPLETE = 0
PHASE_EXISTS = 1
PHASE_FULL = 2
def getCreditEntries(path):
    ...
def getFileCredits(path):
    ...
def appendCredits(path, id, diff):
    ...
class CreditEntry:
    """A class for handling recolors"""
    def __init__(self, name, contact):
        ...

class TrackerNode:
    def __init__(self, node_dict):
        ...
    def getDict(self):
        ...

class CreditNode:
    def __init__(self, node_dict):
        ...
    def getDict(self):
        ...

def loadNameFile(name_path):
    ...
def initCreditDict():
    ...
def initSubNode(name, canon):
    ...
def getCurrentCompletion(dict, prefix):
    ...
def updateFiles(dict, species_path, prefix):
    ...
def updateCreditFromEntries(credit_data, credit_entries):
    ...
def fileSystemToJson(dict, species_path, prefix, tier):
    ...
def isDataPopulated(sub_dict):
    ...
def deleteData(path):
    ...
def getIdxName(tracker_dict, full_idx):
    ...
def findSlotIdx(sub_dict, name):
    ...
def iterateTracker(tracker_dict, func, full_idx):
    ...
def findFullTrackerIdx(tracker_dict, name_args, depth):
    ...
def isShinyIdx(full_idx):
    ...
def createShinyIdx(full_idx, shiny):
    ...
def getNodeFromIdx(tracker_dict, full_idx, depth):
    ...
def getStatsFromFilename(filename):
    ...
def genderDiffExists(form_dict, asset_type):
    ...
def genderDiffPopulated(form_dict, asset_type):
    ...
def createGenderDiff(form_dict, asset_type):
    ...
def createShinyGenderDiff(color_dict, asset_type):
    ...
def removeGenderDiff(form_dict, asset_type):
    ...
def removeColorGenderDiff(color_dict, asset_type):
    ...
def createFormNode(name, canon):
    ...
def createSpeciesNode(name):
    ...
def clearSubmissions(node):
    ...
"""
def updateNameFile(name_path, name_dict, include_all):
    ...
def addNameStat(name_dict, name, portrait):
    ...
def updateNameStats(name_dict, dict):
    ...
def renameJsonCredits(dict, old_name, new_name):
    ...
def renameFileCredits(species_path, old_name, new_name):
    ...
def getDirFromIdx(base_path, asset_type, full_idx):
    ...
def moveNodeFiles(dir_from, dir_to, is_dir):
    ...
def swapNodeMiscFeatures(node_from, node_to):
    ...
def swapNodeAssetFeatures(node_from, node_to, asset_type):
    ...
def swapFolderPaths(base_path, tracker, asset_type, full_idx_from, full_idx_to):
    ...
def swapAllSubNodes(base_path, tracker, full_idx_from, full_idx_to):
    ...
def hasLock(dict, asset_type, recursive):
    ...
def setCanon(dict, canon):
    ...
"""
def sanitizeName(str):
    ...
def sanitizeCredit(str):
    ...
```

### Scripts/monster_sync.py
- Summary: Utility: get_credentials, get_sheet_id, main | [network, filesystem, state_mutation] | → 3 external calls
- Key symbols: `get_credentials()`, `get_sheet_id()`, `main()`

*Code excerpt*

```python
import os
import httplib2
from apiclient import discovery
from oauth2client import client
from oauth2client import tools
from oauth2client.file import Storage
from monsterGen import MonsterGen
from subprocess import call
import argparse
SCOPES = 'GC_REDACTED · url'
CLIENT_SECRET_FILE = 'GC_REDACTED · secret'
APPLICATION_NAME = 'Monster Sync'
SHEET_ID_FILE = 'monster_sheet_id.txt'
def get_credentials():
    """Gets valid user credentials from storage."""
    ...
def get_sheet_id():
    """Gets the ID of the google spreadsheet to access."""
    ...
def main():
    """Synchronizes exclusive items for the project."""
    ...
```

### Scripts/wiki_sync.py
- Summary: Utility: request_with_retry, uploadPage, takeOurs, mergeDesc, mergeDocNotes | [database, network, filesystem]
- Key symbols: `WikiGen.request_with_retry(self, request)`, `WikiGen.uploadPage(self, dir, file, page, ...)`, `WikiGen.takeOurs(self, content, last_content)`, `WikiGen.mergeDesc(self, content, last_content)`, `WikiGen.mergeDocNotes(self, content, last_content)`, `WikiGen.uploadDir(self, dir, child)`

*Code excerpt*

```python
import os
import time
from oauth2client import tools
import json
import requests
import re
from urllib.error import HTTPError
import argparse
APPLICATION_NAME = 'Wiki Sync'
class WikiGen:
    def __init__(self, credentials):
        ...
    def request_with_retry(self, request):
        ...
    def uploadPage(self, dir, file, page, mergeF):
        ...
    def takeOurs(self, content, last_content):
        ...
    def mergeDesc(self, content, last_content):
        ...
    def mergeDocNotes(self, content, last_content):
        ...
    def uploadDir(self, dir, child):
        ...
    def uploadDirF(self, dir, child, mergeF):
        ...

def get_credentials():
    """Gets valid user credentials from storage. Returns: Credentials, the obtained credential."""
    ...
def main():
    """Synchronizes data with the wiki"""
    ...
```

### Scripts/monsterGen.py
- Summary: Utility: write_data_text, load_sheet_text | [database, network, filesystem] | → 4 external calls
- Key symbols: `MonsterGen.write_data_text(self, txt_name, sheet_name)`, `MonsterGen.load_sheet_text(self, txt_name, sheet_name)`

*Code excerpt*

```python
import os
import httplib2
import xml.etree.ElementTree as ET
import glob
import time
from apiclient import discovery
from sheetMerge import SheetMerge, WAIT_TIME
SHEET_CONTENT_START = 2
class MonsterGen((SheetMerge)):
    """A class for syncronizing the strings in the project files with the google doc spreadsheets containing translations."""
    def __init__(self, credentials, id):
        ...
    def write_data_text(self, txt_name, sheet_name):
        """Writes data from a txt to the sheet"""
        ...
    def load_sheet_text(self, txt_name, sheet_name):
        """Loads sheet text and writes it to txt file."""
        ...
    def _merge_sheet_table(self, sheet_name, sheet, table):
        """Takes the local array of values, and writes directly to the remote google sheet."""
        ...
```

### Scripts/sprite_sync.py
- Summary: Utility: getDict, initTransferNode, loadTransferMap, getDict, generateMap | [filesystem, state_mutation] | → 3 external calls
- Key symbols: `CreditNode.getDict(self)`, `CreditNode.initTransferNode()`, `CreditNode.loadTransferMap(path)`, `TransferNode.getDict(self)`, `TransferNode.generateMap(transfer_dict, dict, name_stack, added_nodes)`, `TransferNode.importFiles(orig_path, out_path, file_diff, add_idle)`

*Code excerpt*

```python
import os
import re
import json
import shutil
from PIL import Image
import TrackerUtils
import utils as exUtils
TRANSFER_NONE = -2
TRANSFER_DEFAULT = -1
class CreditNode:
    def __init__(self, node_dict):
        ...
    def getDict(self):
        ...

def initTransferNode():
    ...
def loadTransferMap(path):
    ...
class TransferNode:
    def __init__(self, node_dict):
        ...
    def getDict(self):
        ...

def generateMap(transfer_dict, dict, name_stack, added_nodes):
    ...
def importFiles(orig_path, out_path, file_diff, add_idle):
    ...
def importFolders(prefix, base_path, transfer_dict, out_path, dict_path, diff):
    ...
def updateTransfers(base_path, out_path):
    ...
def transferWithMap(base_path, out_path, over_transfer):
    ...
def main():
    """Synchronizes sprites from spritecollab (and a custom folder)."""
    ...
```

### Scripts/tile_formatter.py
- Summary: Model: IsFullBlank, CheckBlank, HasData, Recolor, ArrangeDtefBase | [database, filesystem, state_mutation]
- Key symbols: `IsFullBlank(img)`, `CheckBlank(img, start)`, `HasData(img, tier)`, `Recolor(img, palette, index)`, `ArrangeDtefBase(inImg)`, `ArrangeDtefFrames(inImg, frame_count)`

*Code excerpt*

```python
from PIL import Image
import sys
import os
import re
import shutil
import math
import xml.etree.ElementTree as ET
import xml.dom.minidom as minidom
TILE_SIZE = 24
TOTAL_TILES = 47
PALETTE_SIZE = 10
TOTAL_COLORS = 16
def IsFullBlank(img):
    ...
def CheckBlank(img, start):
    ...
def HasData(img, tier):
    ...
def Recolor(img, palette, index):
    ...
def ArrangeDtefBase(inImg):
    ...
def ArrangeDtefFrames(inImg, frame_count):
    ...
def ArrangeDtefVariants(inImg, variant_count):
    ...
def ParseDtefInfo(filename):
    ...
def ReshapeVariantLayers(layers):
    ...
def ConvertToDtefType(outDir, idx, variants, durations):
    ...
def ConvertToDtef(inDir, outDir):
    ...
def ConvertLayer(outDir, name, tileset, paletteset, anim_durs, layers, totalIndex):
    ...
def ConvertTileset(inDir, outDir, fileName, totalIndex):
    """Takes in a generic-rip PMD tileset folder, containing all tile combinations and palettes. Converts it to PMDO-input tileset folder, consisting of all tile combinations in all animation (palette) frames"""
    ...
def ConvertAllToDtef(inDir, outDir):
    ...
def ConvertAllTilesets(inDir, outDir):
    ...
```

### Scripts/localization.py
- Summary: Utility: create_color_req, open_sheet, close_sheet, merge_main_text, merge_script_text | [database, network, filesystem] | → 6 external calls
- Key symbols: `create_color_req(sheet_id, row_range, col_range, color)`, `Localization.open_sheet(self)`, `Localization.close_sheet(self)`, `Localization.merge_main_text(self, sheet_name, resx_path, support)`, `Localization.merge_script_text(self, sheet_name, folder, support)`, `Localization.merge_data_text(self, txt_name, sheet_name, type_name, ...)`

*Code excerpt*

```python
import os
import xml.etree.ElementTree as ET
import glob
import time
from sheetMerge import SheetMerge, WAIT_TIME
SHEET_CONTENT_START = 4
KEY_INDEX = 0
COMMENT_INDEX = 1
DEFAULT_COLOR = {'red' : 1.0, 'green' : 1.0, 'blue' : 1.0 }
def create_color_req(sheet_id, row_range, col_range, color):
    ...
class Localization((SheetMerge)):
    """A class for syncronizing the strings in the project files with the google doc spreadsheets containing translations."""
    def __init__(self, credentials, id):
        ...
    def open_sheet(self):
        ...
    def close_sheet(self):
        ...
    def merge_main_text(self, sheet_name, resx_path, support):
        """Merges together the project's hardcoded strings (such as menu text) with the remote google sheet. Writes back to both of them."""
        ...
    def merge_script_text(self, sheet_name, folder, support):
        """Merges together the project's script strings (such as map-specific dialogue) with the remote google sheet. Writes back to both of them."""
        ...
    def _recursive_find_strings(self, folder, sub_folder, resource_keys):
        """Recursively searches a folder for "strings.resx""""
        ...
    def merge_data_text(self, txt_name, sheet_name, type_name, support):
        """Merges together the project's data entry strings (such as item/move names) with the remote google sheet. Writes back to both of them."""
        ...
    def merge_enum_text(self, sheet_name, type_name, support):
        """Merges together the project's enum entry strings (specifically with exclusive items) with the remote google sheet. Writes back to both of them."""
        ...
    def load_special_text(self, sheet_name, support):
        """Merges together the specially treated hardcoded text with the remote google sheet. Writes back to both of them, and updates support to map the location codes to actual names."""
        ...
    def load_support_text(self, file_name, support):
        """Reads a very specific value from the Special spreadsheet and writes it to hardcode. Along with writing the list of supported languages"""
        ...
    def _query_sheet(self, sheet_name):
        """Gets all translations from a given google sheet, automatically figuring out height/width. Includes header row for language key."""
        ...
    def _query_sheet_colored(self, sheet_name):
        """Gets all translations from a given google sheet, automatically figuring out height/width. Includes header row for language key."""
        ...
    def _query_sheet_range(self, sheet_name, total_rows):
        ...
    def _query_sheet_range_colored(self, sheet_name, total_rows):
        """Gets all translations from a given google sheet, automatically figuring out height/width. Includes header row for language key."""
        ...
    def _query_resx(self, resx_path):
        """Gets all translation entries from a given resx file.  Only key, comments, and english."""
        ...
    def _update_support(self, header_row, sheet, support):
        """Updates the dictionary of supported languages based on what is seen in the sheet."""
        ...
    def _merge_sheet_table(self, sheet_name, colored_sheet, table):
        """Takes the array of localization strings from google sheets, and merges it with the array of localization strings from the local copy. It writes directly to the remote google sheet."""
        ...
    def _write_lang_resx(self, header_row, sheet, resx_path):
        """Takes the array of localization strings from google sheets, and writes it to a .resx file"""
        ...
```

### Scripts/zone_sync.py
- Summary: Utility: get_credentials, get_sheet_ids, main | [network, filesystem, state_mutation] | → 3 external calls
- Key symbols: `get_credentials()`, `get_sheet_ids()`, `main()`

*Code excerpt*

```python
import os
import httplib2
from apiclient import discovery
from oauth2client import client
from oauth2client import tools
from oauth2client.file import Storage
from zoneGen import ZoneGen
from subprocess import call
import argparse
SCOPES = 'GC_REDACTED · url'
CLIENT_SECRET_FILE = 'GC_REDACTED · secret'
APPLICATION_NAME = 'Localization Sync'
SHEET_ID_FILE = 'zone_sheet_id.txt'
def get_credentials():
    """Gets valid user credentials from storage."""
    ...
def get_sheet_ids():
    """Gets the ID of the google spreadsheet to access."""
    ...
def main():
    """Synchronizes exclusive items for the project."""
    ...
```

### Scripts/string_sync.py
- Summary: Utility: get_credentials, get_sheet_id, main | [database, network, filesystem] | → 7 external calls
- Key symbols: `get_credentials()`, `get_sheet_id()`, `main()`

*Code excerpt*

```python
import os
import httplib2
from apiclient import discovery
from oauth2client import client
from oauth2client import tools
from oauth2client.file import Storage
from localization import Localization
from subprocess import call
import argparse
SCOPES = 'GC_REDACTED · url'
CLIENT_SECRET_FILE = 'GC_REDACTED · secret'
APPLICATION_NAME = 'Localization Sync'
SHEET_ID_FILE = 'string_sheet_id.txt'
def get_credentials():
    """Gets valid user credentials from storage."""
    ...
def get_sheet_id():
    """Gets the ID of the google spreadsheet to access."""
    ...
def main():
    """Synchronizes all strings in the entire project.  Hardcode, Script, and Data. This code makes some hardcoded assumptions about the rest of the project file structure: -The location of the hardcoded string table"""
    ...
```

### Scripts/zoneGen.py
- Summary: Utility: write_data_text, load_sheet_texts, parseRange | [database, network, filesystem] | → 4 external calls
- Key symbols: `ZoneGen.write_data_text(self, txt_name, sheet_name)`, `ZoneGen.load_sheet_texts(self)`, `ZoneGen.parseRange(self, startStr, endStr)`

*Code excerpt*

```python
import os
import httplib2
import xml.etree.ElementTree as ET
import glob
import time
from apiclient import discovery
from sheetMerge import SheetMerge
SHEET_CONTENT_START = 2
class ZoneGen((SheetMerge)):
    """A class for syncronizing the strings in the project files with the google doc spreadsheets containing translations."""
    def __init__(self, credentials, id):
        ...
    def write_data_text(self, txt_name, sheet_name):
        """Writes data from a txt to the sheet"""
        ...
    def load_sheet_texts(self):
        """Loads sheet text and writes it to txt file."""
        ...
    def parseRange(self, startStr, endStr):
        ...
    def _query_items(self, sheet_name):
        """Gets all data from a given google sheet, automatically figuring out height/width. Includes header row."""
        ...
    def _query_mons(self, sheet_name):
        """Gets all data from a given google sheet, automatically figuring out height/width. Includes header row."""
        ...
```

### Scripts/talk_sync.py
- Summary: Utility: get_credentials, get_sheet_id, main | [database, network, filesystem] | → 2 external calls
- Key symbols: `get_credentials()`, `get_sheet_id()`, `main()`

*Code excerpt*

```python
import os
import httplib2
from apiclient import discovery
from oauth2client import client
from oauth2client import tools
from oauth2client.file import Storage
from talkGen import TalkGen
from subprocess import call
import argparse
SCOPES = 'GC_REDACTED · url'
CLIENT_SECRET_FILE = 'GC_REDACTED · secret'
APPLICATION_NAME = 'Talk Sync'
SHEET_ID_FILE = 'talk_sheet_id.txt'
def get_credentials():
    """Gets valid user credentials from storage."""
    ...
def get_sheet_id():
    """Gets the ID of the google spreadsheet to access."""
    ...
def main():
    """Synchronizes all strings in the entire project.  Hardcode, Script, and Data. This code makes some hardcoded assumptions about the rest of the project file structure: -The location of the hardcoded string table"""
    ...
```

### Scripts/itemGen.py
- Summary: Utility: write_data_text, load_sheet_text, merge_data_text | [database, network, filesystem] | → 7 external calls
- Key symbols: `ItemGen.write_data_text(self, txt_name, sheet_name)`, `ItemGen.load_sheet_text(self, txt_name, sheet_name)`, `ItemGen.merge_data_text(self, txt_name, sheet_name)`

*Code excerpt*

```python
import os
import shutil
import httplib2
import xml.etree.ElementTree as ET
import glob
import time
from apiclient import discovery
from sheetMerge import SheetMerge
SHEET_CONTENT_START = 2
WAIT_TIME = 3
class ItemGen((SheetMerge)):
    """A class for syncronizing the strings in the project files with the google doc spreadsheets containing translations."""
    def __init__(self, credentials, id):
        ...
    def write_data_text(self, txt_name, sheet_name):
        """Writes data from a txt to the sheet"""
        ...
    def load_sheet_text(self, txt_name, sheet_name):
        """Loads sheet text and writes it to txt file."""
        ...
    def merge_data_text(self, txt_name, sheet_name):
        """Merges together the specified mons in the data sheet with the mons in the txt"""
        ...
    def _sheet_format(self, table):
        ...
    def _get_family_dict(self, sheet):
        ...
    def _get_family_diff(self, f1, f2):
        ...
    def _get_existing_families(self, remote_families, min_species):
        ...
    def _merge_sheet_table(self, sheet_name, sheet, table, prev_table):
        """Takes the array of exclusive items from google sheets, and merges it with the array of exclusive items from the local copy. It writes directly to the remote google sheet, and can only add/edit.  No deletes."""
        ...
```

### Scripts/font_maker.py
- Summary: Factory: shrinkSprites, shrinkSprite, formatSprites, clearSprite, shadowSprite | [database, filesystem, state_mutation]
- Key symbols: `shrinkSprites(inDir, outDir)`, `shrinkSprite(inDir, inFile, outDir)`, `formatSprites(inDir)`, `clearSprite(inDir)`, `shadowSprite(inDir)`, `trimSprite(inDir)`

*Code excerpt*

```python
from PIL import Image
import os
import re
import shutil
def shrinkSprites(inDir, outDir):
    ...
def shrinkSprite(inDir, inFile, outDir):
    ...
def formatSprites(inDir):
    ...
def clearSprite(inDir):
    ...
def shadowSprite(inDir):
    ...
def trimSprite(inDir):
    ...
def createCells(inDir, outDir, tileSize):
    ...
def CheckBlank(img, start, size):
    ...
def GetFontSize(img, start, size):
    ...
def divSheet(inDir):
    ...
def divRectSheet(inDir):
    ...
def foundImg(inImg, firstWidth, x):
    ...
def detectRowSheet(inDir, firstWidth):
    ...
```

### Scripts/item_sync.py
- Summary: Utility: get_credentials, get_sheet_id, main | [database, network, filesystem] | → 4 external calls
- Key symbols: `get_credentials()`, `get_sheet_id()`, `main()`

*Code excerpt*

```python
import os
import httplib2
from apiclient import discovery
from oauth2client import client
from oauth2client import tools
from oauth2client.file import Storage
from itemGen import ItemGen
from subprocess import call
import argparse
SCOPES = 'GC_REDACTED · url'
CLIENT_SECRET_FILE = 'GC_REDACTED · secret'
APPLICATION_NAME = 'Item Sync'
SHEET_ID_FILE = 'item_sheet_id.txt'
def get_credentials():
    """Gets valid user credentials from storage."""
    ...
def get_sheet_id():
    """Gets the ID of the google spreadsheet to access."""
    ...
def main():
    """Synchronizes exclusive items for the project."""
    ...
```

### Scripts/Constants.py
- Summary: Config

*Code excerpt*

```python
PORTRAIT_SIZE = 0
PORTRAIT_TILE_X = 0
PORTRAIT_TILE_Y = 0
PORTRAIT_SHEET_WIDTH = PORTRAIT_SIZE * PORTRAIT_TILE_X
PORTRAIT_SHEET_HEIGHT = PORTRAIT_SIZE * PORTRAIT_TILE_Y
CROP_PORTRAITS = True
COMPLETION_EMOTIONS = []
EMOTIONS = []
ACTION_MAP = { }
COMPLETION_ACTIONS = []
ACTIONS = []
MULTI_SHEET_XML = "AnimData.xml"
```

### Scripts/utils.py
- Summary: Utility: centerBounds, roundUpBox, addToBounds, addLoc, getCoveredBounds | [state_mutation]
- Key symbols: `MultipleOffsetError.centerBounds(bounds, center)`, `MultipleOffsetError.roundUpBox(minBox)`, `MultipleOffsetError.addToBounds(bounds, add, sub)`, `MultipleOffsetError.addLoc(loc1, loc2, sub)`, `MultipleOffsetError.getCoveredBounds(inImg, max_box)`, `MultipleOffsetError.addToPalette(palette, img)`

*Code excerpt*

```python
class MultipleOffsetError((Exception)):
    def __init__(self, message):
        ...

def centerBounds(bounds, center):
    ...
def roundUpBox(minBox):
    ...
def addToBounds(bounds, add, sub=False):
    ...
def addLoc(loc1, loc2, sub=False):
    ...
def getCoveredBounds(inImg, max_box=None):
    ...
def addToPalette(palette, img):
    ...
def getOffsetFromRGB(img, bounds, black, r, g, b, white):
    ...
def combineExtents(extent1, extent2):
    ...
def roundUpToMult(inInt, inMult):
    ...
def imgsEqual(img1, img2, flip=False):
    ...
def offsetsEqual(offset1, offset2, imgWidth, flip=False):
    ...
```

### Scripts/script_maker.py
- Summary: Factory: write_script | [filesystem]
- Key symbols: `write_script(script_path)`

*Code excerpt*

```python
import os
def write_script(script_path):
    """Generates a generic init lua file for zone exiting"""
    ...
```

## Architectural Analysis

### Detected Layers

- **Model** (25 files): `PMDOSetup/Program.cs`, `DataGenerator/Program.cs`, `DataGenerator/Data/DataInfo.cs`, `DataGenerator/Data/ItemInfo.cs` +21 more
- **Factory** (2 files): `Scripts/font_maker.py`, `Scripts/script_maker.py`
- **Config** (1 files): `Scripts/Constants.py`

### Hotspots (most connected)

1. `Scripts/localization.py`: Utility: create_color_req, open_sheet, close_sheet, merge_main_text, merge_script_text | [database, network, filesystem] | → 6 external calls
2. `Scripts/TrackerUtils.py`: Utility: getCreditEntries, getFileCredits, appendCredits, getDict, getDict | [database, network, filesystem]
3. `Scripts/sheetMerge.py`: Model: open_sheet, close_sheet | [database, network, filesystem]
4. `Scripts/tile_formatter.py`: Model: IsFullBlank, CheckBlank, HasData, Recolor, ArrangeDtefBase | [database, filesystem, state_mutation]
5. `Scripts/sprite_sync.py`: Utility: getDict, initTransferNode, loadTransferMap, getDict, generateMap | [filesystem, state_mutation] | → 3 external calls

## README

# PMD: Origins #

Open source Pokémon roguelike with modding tools.

## Thread on Pokécommunity
https://www.pokecommunity.com/showthread.php?p=10325347

## Wiki
https://wiki.pmdo.pmdcollab.org/Main_Page

# Download
https://github.com/audinowho/PMDODump/releases

# How to Run
Follow the instructions inside the `README.txt` file in the game folder.

# Repository
This repository contains only code that builds the data used in PMDO, its updater, and scripts that are run to deploy it.  It does not contain the base engine of the game!  The submodules supply those things:

## Submodules
* PMDC: Contains battle system code roguelike engine that PMDO runs on.
* DumpAsset: Contains the full asset data for PMDO.
* RawAsset: Contains unconverted graphics.

## Pull all submodules recursively.
* Run `git submodule update --init --recursive` to get all the submodules.
* You may need to regenerate NuGet packages for the RogueEssence solution first, before building.

## Building Game
* Run `dotnet publish -c Release -r win-x86 PMDC/PMDC/PMDC.csproj` to publish to Windows x86.
* Run `dotnet publish -c Release -r win-x64 PMDC/PMDC/PMDC.csproj` to publish to Windows.
* Run `dotnet publish -c Release -r linux-x64 PMDC/PMDC/PMDC.csproj` to publish to Linux.
* Run `dotnet publish -c Release -r osx-x64 PMDC/PMDC/PMDC.csproj` to publish to Mac.
* Files will appear in the `publish` folder.

## Building Server
* Run `dotnet publish -c Release -r win-x64 PMDC/RogueEssence/WaypointServer/WaypointServer.csproj` to publish to Windows.
* Run `dotnet publish -c Release -r linux-x64 PMDC/RogueEssence/WaypointServer/WaypointServer.csproj` to publish to Linux.

## Building Installer/Updater
* Run `dotnet publish -c Release -r win-x64 PMDOSetup/PMDOSetup.csproj` to publish to Windows.
* Run `dotnet publish -c Release -r linux-x64 PMDOSetup/PMDOSetup.csproj` to publish to Linux.
* Run `dotnet publish -c Release -r osx-x64 PMDOSetup/PMDOSetup.csproj` to publish to Mac.

*[README truncated see repo for full text]*

## File Tree

```
repo/
├── .config/  (1 files)
│   └── dotnet-tools.json
├── .github/  (1 files)
│   └── workflows/  (1 files)
│       └── deploy.yml
├── DataAsset/  (89 files)
│   ├── Item/  (5 files)
│   │   ├── AutoItemRef.txt
│   │   ├── EvoTreeRef.txt
│   │   ├── EvoTreeRef_prev.txt
│   │   ├── ExclusiveItem.out.txt
│   │   └── PreAutoItem.txt
│   ├── Monster/  (5 files)
│   │   ├── personality_in.txt
│   │   ├── personality_out.txt
│   │   ├── pokedex.9.sqlite
│   │   ├── releases.out.txt
│   │   └── releases.txt
│   ├── String/  (28 files)
│   │   ├── AI.out.txt
│   │   ├── changelog.txt
│   │   ├── Element.out.txt
│   │   ├── ExclusiveItemEffect.out.txt
│   │   ├── ExclusiveItemEffect.txt
│   │   ├── ExclusiveItemType.out.txt
│   │   ├── ExclusiveItemType.txt
│   │   ├── Ground.out.txt
│   │   ├── Ground.txt
│   │   ├── Intrinsic.out.txt
│   │   ├── Intrinsic.txt
│   │   ├── Item.out.txt
│   │   ├── Item.txt
│   │   ├── Map.out.txt
│   │   ├── Map.txt
│   │   ├── MapStatus.out.txt
│   │   ├── MapStatus.txt
│   │   ├── Rank.out.txt
│   │   ├── Skill.out.txt
│   │   ├── Skill.txt
│   │   ├── Skin.out.txt
│   │   ├── Special.out.txt
│   │   ├── Status.out.txt
│   │   ├── Status.txt
│   │   ├── Tile.out.txt
│   │   ├── Tile.txt
│   │   ├── Zone.out.txt
│   │   └── Zone.txt
│   └── Zone/  (51 files)
│       ├── Abyssal_Island.out.txt
│       ├── Ambush_Forest.out.txt
│       ├── Barren_Tundra.out.txt
│       ├── Bravery_Road.out.txt
│       ├── Castaway_Cave.out.txt
│       ├── Cave_Of_Solace.out.txt
│       ├── Champion_Road.out.txt
│       ├── Clouded_Road.out.txt
│       ├── Copper_Quarry.out.txt
│       ├── Depleted_Basin.out.txt
│       ├── Deserted_Fortress.out.txt
│       ├── Energy_Garden.out.txt
│       ├── Eon_Island_Cave.out.txt
│       ├── Eon_Island_Coast.out.txt
│       ├── Eon_Island_Field.out.txt
│       ├── Eon_Island_Peak.out.txt
│       ├── Exotic_Wilds.out.txt
│       ├── Fertile_Valley.out.txt
│       ├── Flyaway_Cliffs.out.txt
│       ├── FORBIDDEN.out.txt
│       ├── Forsaken_Desert.out.txt
│       ├── Geode_Crevice.out.txt
│       ├── Glacial_Path.out.txt
│       ├── Hope_Road.out.txt
│       ├── Illusory_Ridge.out.txt
│       ├── Lava_Floe_Island.out.txt
│       ├── Magnetic_Quarry.out.txt
│       ├── Moonlit_Courtyard.out.txt
│       ├── Moonlit_Temple.out.txt
│       ├── Muddy_Valley.out.txt
│       ├── Oblivion_Valley.out.txt
│       ├── Overgrown_Wilds.out.txt
│       ├── PreZone.txt
│       ├── Primeval_Fissure.out.txt
│       ├── Relic_Tower.out.txt
│       ├── Royal_Garden.out.txt
│       ├── Scratchpad.out.txt
│       ├── Sea_Current_Maze.out.txt
│       ├── Secret_Garden.out.txt
│       ├── Sleeping_Caldera.out.txt
│       ├── Snowbound_Path.out.txt
│       ├── Starfall_Heights.out.txt
│       ├── The_Sky.out.txt
│       ├── Thunderstruck_Pass.out.txt
│       ├── Tiny_Tunnel.out.txt
│       ├── Treacherous_Mountain.out.txt
│       ├── Trickster_Maze.out.txt
│       ├── Trickster_Woods.out.txt
│       ├── Veiled_Ridge.out.txt
│       ├── Wayward_Wetlands.out.txt
│       └── Wisdom_Road.out.txt
├── DataGenerator/  (36 files)
│   ├── Data/  (29 files)
│   │   ├── Skills/  (3 files)
│   │   │   ├── SkillInfo.cs
│   │   │   ├── SkillsGen5Plus.cs
│   │   │   └── SkillsPMD.cs
│   │   ├── Zones/  (10 files)
│   │   │   ├── MapInfo.cs
│   │   │   ├── ZoneInfo.cs
│   │   │   ├── ZoneInfoBase.cs
│   │   │   ├── ZoneInfoChallenge.cs
│   │   │   ├── ZoneInfoHelpers.cs
│   │   │   ├── ZoneInfoLists.cs
│   │   │   ├── ZoneInfoOptional.cs
│   │   │   ├── ZoneInfoPostgame.cs
│   │   │   ├── ZoneInfoRogue.cs
│   │   │   └── ZoneInfoTables.cs
│   │   ├── AIInfo.cs
│   │   ├── AutoItemInfo.cs
│   │   ├── DataInfo.cs
│   │   ├── ElementInfo.cs
│   │   ├── EmoteInfo.cs
│   │   ├── GrowthInfo.cs
│   │   ├── IntrinsicInfo.cs
│   │   ├── ItemInfo.cs
│   │   ├── MapStatusInfo.cs
│   │   ├── MonsterInfo.cs
│   │   ├── RankInfo.cs
│   │   ├── SkillGroupInfo.cs
│   │   ├── SkinInfo.cs
│   │   ├── StatusInfo.cs
│   │   ├── TileInfo.cs
│   │   └── ZoneInfoLists.cs
│   ├── Dev/  (2 files)
│   │   ├── Localization.cs
│   │   └── WikiUtils.cs
│   ├── Properties/  (1 files)
│   │   └── launchSettings.json
│   ├── App.config
│   ├── DataGenerator.csproj
│   ├── GenPath.cs
│   └── Program.cs
├── DumpAsset/  (0 files)
├── PMDC/  (0 files)
├── PMDOSetup/  (3 files)
│   ├── Properties/  (1 files)
│   │   └── launchSettings.json
│   ├── PMDOSetup.csproj
│   └── Program.cs
├── RawAsset/  (0 files)
├── Scripts/  (23 files)
│   ├── Constants.py
│   ├── doc_sync.py
│   ├── font_maker.py
│   ├── item_sync.py
│   ├── itemGen.py
│   ├── localization.py
│   ├── monster_sync.py
│   ├── monsterGen.py
│   ├── README_localization.txt
│   ├── README_sprites.txt
│   ├── requirements.txt
│   ├── script_maker.py
│   ├── sheetMerge.py
│   ├── sprite_sync.py
│   ├── string_sync.py
│   ├── talk_sync.py
│   ├── talkGen.py
│   ├── tile_formatter.py
│   ├── TrackerUtils.py
│   ├── utils.py
│   ├── wiki_sync.py
│   ├── zone_sync.py
│   └── zoneGen.py
├── .editorconfig
├── .gitignore
├── .gitmodules
├── CHANGELOG.md
├── deploy
├── docfx.json
├── LICENSE
├── PMDOData.sln
└── README.md
```

## Module Dependency Map

No internal dependencies detected.


---
*Generated by [git-context](https://github.com/RamachandraKulkarni/git-context) v1.2.1*
