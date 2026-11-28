import { MediaConvertClient, CreateJobCommand } from "@aws-sdk/client-mediaconvert";

const DESTINATION_BUCKET = process.env.DESTINATION_BUCKET;
const MEDIACONVERT_ROLE_ARN = process.env.MEDIACONVERT_ROLE_ARN;
const mcClient = new MediaConvertClient({});

export const handler = async (event) => {
  console.log("Received S3 raw video upload event:", JSON.stringify(event, null, 2));

  try {
    const s3Record = event.Records[0].s3;
    const srcBucket = s3Record.bucket.name;
    const srcKey = decodeURIComponent(s3Record.object.key.replace(/\+/g, " "));

    console.log(`Source file uploaded: s3://${srcBucket}/${srcKey}`);

    // Determine output folder name (remove file extensions)
    const fileBaseName = srcKey.substring(0, srcKey.lastIndexOf(".")) || srcKey;
    const destinationUrl = `s3://${DESTINATION_BUCKET}/${fileBaseName}/`;

    const jobSettings = {
      Role: MEDIACONVERT_ROLE_ARN,
      Settings: {
        AdAvailOffset: 0,
        Inputs: [
          {
            AudioSelectors: {
              "Audio Selector 1": {
                Offset: 0,
                DefaultSelection: "DEFAULT",
                ProgramSelection: 1
              }
            },
            VideoSelector: {
              ColorSpace: "FOLLOW",
              Rotate: "DEGREE_0"
            },
            FilterEnable: "AUTO",
            PsiControl: "PSI_ONLY",
            FilterStrength: 0,
            DeblockFilter: "DISABLED",
            DenoiseFilter: "DISABLED",
            TimecodeSource: "EMBEDDED",
            FileInput: `s3://${srcBucket}/${srcKey}`
          }
        ],
        OutputGroups: [
          {
            Name: "Apple HLS",
            Outputs: [
              // 480p Output
              {
                ContainerSettings: {
                  Container: "M3U8",
                  M3u8Settings: {
                    AudioGroupId: "program_audio",
                    AudioRenditionSets: "program_audio",
                    AudioTrackType: "ALTERNATE_AUDIO_AUTO_SELECT",
                    IFrameOnlyPlaylists: "EXCLUDE",
                    NielsenId3Behavior: "NO_PASSTHROUGH",
                    ProgramDateTime: "EXCLUDE",
                    ProgramDateTimePeriod: 600,
                    TimedMetadataBehavior: "NO_PASSTHROUGH"
                  }
                },
                VideoDescription: {
                  Width: 854,
                  Height: 480,
                  CodecSettings: {
                    Codec: "H_264",
                    H264Settings: {
                      RateControlMode: "QVBR",
                      QvbrSettings: { MaxAverageBitrate: 800000 },
                      MaxBitrate: 1000000,
                      SceneChangeDetect: "ENABLED",
                      GopSize: 90,
                      GopSizeUnits: "FRAMES"
                    }
                  }
                },
                AudioDescriptions: [
                  {
                    AudioTypeControl: "FOLLOW_INPUT",
                    CodecSettings: {
                      Codec: "AAC",
                      AacSettings: {
                        AudioDescriptionBroadcasterMix: "NORMAL",
                        RateControlMode: "CBR",
                        CodecProfile: "LC",
                        Bitrate: 96000,
                        SampleRate: 48000,
                        CodingMode: "CODING_MODE_2_0"
                      }
                    },
                    LanguageCodeControl: "FOLLOW_INPUT"
                  }
                ],
                OutputSettings: {
                  HlsSettings: {
                    AudioGroupId: "program_audio",
                    SegmentModifier: "$Bandwidth$",
                    SegmentLength: 6
                  }
                },
                NameModifier: "_480p"
              },
              // 720p Output
              {
                ContainerSettings: {
                  Container: "M3U8",
                  M3u8Settings: {
                    AudioGroupId: "program_audio",
                    AudioRenditionSets: "program_audio",
                    AudioTrackType: "ALTERNATE_AUDIO_AUTO_SELECT",
                    IFrameOnlyPlaylists: "EXCLUDE",
                    NielsenId3Behavior: "NO_PASSTHROUGH",
                    ProgramDateTime: "EXCLUDE",
                    ProgramDateTimePeriod: 600,
                    TimedMetadataBehavior: "NO_PASSTHROUGH"
                  }
                },
                VideoDescription: {
                  Width: 1280,
                  Height: 720,
                  CodecSettings: {
                    Codec: "H_264",
                    H264Settings: {
                      RateControlMode: "QVBR",
                      QvbrSettings: { MaxAverageBitrate: 2500000 },
                      MaxBitrate: 3000000,
                      SceneChangeDetect: "ENABLED",
                      GopSize: 90,
                      GopSizeUnits: "FRAMES"
                    }
                  }
                },
                AudioDescriptions: [
                  {
                    AudioTypeControl: "FOLLOW_INPUT",
                    CodecSettings: {
                      Codec: "AAC",
                      AacSettings: {
                        AudioDescriptionBroadcasterMix: "NORMAL",
                        RateControlMode: "CBR",
                        CodecProfile: "LC",
                        Bitrate: 128000,
                        SampleRate: 48000,
                        CodingMode: "CODING_MODE_2_0"
                      }
                    },
                    LanguageCodeControl: "FOLLOW_INPUT"
                  }
                ],
                OutputSettings: {
                  HlsSettings: {
                    AudioGroupId: "program_audio",
                    SegmentModifier: "$Bandwidth$",
                    SegmentLength: 6
                  }
                },
                NameModifier: "_720p"
              },
              // 1080p Output
              {
                ContainerSettings: {
                  Container: "M3U8",
                  M3u8Settings: {
                    AudioGroupId: "program_audio",
                    AudioRenditionSets: "program_audio",
                    AudioTrackType: "ALTERNATE_AUDIO_AUTO_SELECT",
                    IFrameOnlyPlaylists: "EXCLUDE",
                    NielsenId3Behavior: "NO_PASSTHROUGH",
                    ProgramDateTime: "EXCLUDE",
                    ProgramDateTimePeriod: 600,
                    TimedMetadataBehavior: "NO_PASSTHROUGH"
                  }
                },
                VideoDescription: {
                  Width: 1920,
                  Height: 1080,
                  CodecSettings: {
                    Codec: "H_264",
                    H264Settings: {
                      RateControlMode: "QVBR",
                      QvbrSettings: { MaxAverageBitrate: 5000000 },
                      MaxBitrate: 6000000,
                      SceneChangeDetect: "ENABLED",
                      GopSize: 90,
                      GopSizeUnits: "FRAMES"
                    }
                  }
                },
                AudioDescriptions: [
                  {
                    AudioTypeControl: "FOLLOW_INPUT",
                    CodecSettings: {
                      Codec: "AAC",
                      AacSettings: {
                        AudioDescriptionBroadcasterMix: "NORMAL",
                        RateControlMode: "CBR",
                        CodecProfile: "LC",
                        Bitrate: 192000,
                        SampleRate: 48000,
                        CodingMode: "CODING_MODE_2_0"
                      }
                    },
                    LanguageCodeControl: "FOLLOW_INPUT"
                  }
                ],
                OutputSettings: {
                  HlsSettings: {
                    AudioGroupId: "program_audio",
                    SegmentModifier: "$Bandwidth$",
                    SegmentLength: 6
                  }
                },
                NameModifier: "_1080p"
              }
            ],
            OutputGroupSettings: {
              Type: "HLS_GROUP_SETTINGS",
              HlsGroupSettings: {
                ManifestDurationFormat: "FLOATING_POINT",
                SegmentLength: 6,
                TimedMetadataId3Action: "NONE",
                DirectoryStructure: "SINGLE_DIRECTORY",
                Destination: destinationUrl,
                MinSegmentLength: 0,
                ClientCache: "ENABLED",
                StreamInfResolution: "INCLUDE",
                ManifestCompression: "NONE",
                CodecSpecification: "RFC_4281",
                OutputSelection: "MANIFESTS_AND_SEGMENTS",
                ProgramDateTime: "EXCLUDE",
                ProgramDateTimePeriod: 600,
                TimedMetadataId3Frame: "PRIV"
              }
            }
          }
        ]
      }
    };

    console.log("Submitting MediaConvert Job Settings:", JSON.stringify(jobSettings, null, 2));

    const response = await mcClient.send(new CreateJobCommand(jobSettings));
    console.log("MediaConvert Job Created Successfully. Job ID:", response.Job.Id);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Transcoding job started successfully",
        jobId: response.Job.Id
      })
    };
  } catch (error) {
    console.error("Transcode Lambda Handler Error:", error);
    throw error;
  }
};
