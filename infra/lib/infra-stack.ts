import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as ecr from 'aws-cdk-lib/aws-ecr';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import * as scheduler from 'aws-cdk-lib/aws-scheduler';
import * as targets from 'aws-cdk-lib/aws-scheduler-targets';

export class InfraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const bucket = new s3.Bucket(this, 'DataBucket', {
      // 要件1: cdk destroy してもバケットを残す
      removalPolicy: cdk.RemovalPolicy.RETAIN,

      // 要件2: パブリックアクセスをすべてブロック
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,

      // 要件3: 暗号化(追加料金なし)
      encryption: s3.BucketEncryption.S3_MANAGED,

      // 要件4: HTTPS以外を拒否
      enforceSSL: true,

    });

    const repository = new ecr.Repository(this, 'FetchRepository', {
      repositoryName: 'nba-fetch',
      imageScanOnPush: true,
      lifecycleRules: [{ maxImageCount: 5 }],
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      emptyOnDelete: true,
    });

    const vpc = new ec2.Vpc(this, 'Vpc', {
      maxAzs: 2,
      natGateways: 0,
      subnetConfiguration: [{
        name: 'Application',
        subnetType: ec2.SubnetType.PUBLIC,
      }],
    });

    const securityGroup = new ec2.SecurityGroup(this, 'FetchSecurityGroup', {
      vpc,
      description: 'Fetch task: no inbound, all outbound',
      allowAllOutbound: true
    });

    // 要件1: VPCの中にECSクラスターを作る
    const cluster = new ecs.Cluster(this, 'Cluster', { vpc });

    // 要件2: ログの保存期間は2週間。cdk destroy したら削除する
    const logGroup = new logs.LogGroup(this, 'FetchLogGroup', {
      retention: logs.RetentionDays.TWO_WEEKS,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // SSMに登録したAPIキーを参照する(値はコードに出てこない)
    const apiKey = ssm.StringParameter.fromSecureStringParameterAttributes(this, 'ApiKey', {
      parameterName: '/nba-daily-batch/balldontlie-api-key',
    });

    // 要件3: Fargateの最小構成(vCPU 0.25、メモリ 512MiB)
    const taskDefinition = new ecs.FargateTaskDefinition(this, 'FetchTaskDefinition', {
      cpu: 256,
      memoryLimitMiB: 512,
    });

    taskDefinition.addContainer('fetch', {
      // 要件4-1: イメージは ECRリポジトリ(repository)の latest タグ
      image: ecs.ContainerImage.fromEcrRepository(repository, 'latest'),
      // 要件4-2: 環境変数 S3_BUCKET にバケット名を渡す
      environment: {
        S3_BUCKET: bucket.bucketName,
      },
      // 要件4-3: 環境変数 BALLDONTLIE_API_KEY に、SSMのapiKeyを「シークレットとして」渡す
      secrets: {
        BALLDONTLIE_API_KEY: ecs.Secret.fromSsmParameter(apiKey),
      },
      // 要件4-4: ログを logGroup に送る(streamPrefix は 'fetch')
      logging: ecs.LogDriver.awsLogs({
        streamPrefix: 'fetch',
        logGroup,
      }),
    });

    // 要件5: タスクに、S3バケットへの「書き込みだけ」の権限を与える
    bucket.grantPut(taskDefinition.taskRole);

    new scheduler.Schedule(this, 'DailyFetchSchedule', {
      // 要件1
      schedule: scheduler.ScheduleExpression.cron({ 
        minute: '0',
        hour: '17',
        timeZone: cdk.TimeZone.ASIA_TOKYO,
      }),
      // 要件2
      target: new targets.EcsRunFargateTask(cluster, {
        taskDefinition,
        vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC },
        securityGroups: [securityGroup],
        assignPublicIp: true,
      }),
      // 要件3
      enabled: true,
    }),

    // run-task を実行するときに使う値を、デプロイ後に表示する
    new cdk.CfnOutput(this, 'ClusterName', { value: cluster.clusterName });
    new cdk.CfnOutput(this, 'TaskDefinitionArn', { value: taskDefinition.taskDefinitionArn });
    new cdk.CfnOutput(this, 'SubnetIds', { value: vpc.publicSubnets.map((s) => s.subnetId).join(',') });
    new cdk.CfnOutput(this, 'SecurityGroupId', { value: securityGroup.securityGroupId });

  }
}