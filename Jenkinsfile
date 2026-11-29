pipeline {
  agent any

  options {
    timestamps()
    disableConcurrentBuilds()
  }

  parameters {
    booleanParam(
      name: 'PUSH_IMAGES',
      defaultValue: false,
      description: 'Push built images to Docker Hub (requires the oatly-dockerhub credential).'
    )
    booleanParam(
      name: 'DEPLOY_TO_K8S',
      defaultValue: false,
      description: 'Deploy pushed images to the configured Kubernetes cluster (main branch only).'
    )
    string(name: 'IMAGE_NAMESPACE', defaultValue: '', description: 'Docker Hub username or organization.')
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Validate') {
      steps {
        script {
          if (params.DEPLOY_TO_K8S && !params.PUSH_IMAGES) {
            error('DEPLOY_TO_K8S requires PUSH_IMAGES.')
          }
          if ((params.PUSH_IMAGES || params.DEPLOY_TO_K8S) &&
              (!params.IMAGE_NAMESPACE?.trim() || params.IMAGE_NAMESPACE == 'YOUR_DOCKERHUB_USER')) {
            error('Set IMAGE_NAMESPACE to your Docker Hub username or organization.')
          }
          if (params.DEPLOY_TO_K8S && env.BRANCH_NAME != 'main') {
            error('Kubernetes deployment is restricted to the main branch.')
          }

          if (isUnix()) {
            sh 'node --check plant-milk-store-backend-full/backend/index.js'
            sh 'node --check plant-milk-store-backend-full/backend/controllers/delivery.controllers.js'
            sh 'node --check plant-milk-store-backend-full/backend/controllers/order.controllers.js'
            sh 'kubectl kustomize deploy/kubernetes > /dev/null'
            dir('frontend') {
              sh 'npm ci && npm run build'
            }
            dir('admin') {
              sh 'npm ci && npm run build'
            }
          } else {
            bat 'node --check plant-milk-store-backend-full\\backend\\index.js'
            bat 'node --check plant-milk-store-backend-full\\backend\\controllers\\delivery.controllers.js'
            bat 'node --check plant-milk-store-backend-full\\backend\\controllers\\order.controllers.js'
            bat 'kubectl kustomize deploy\\kubernetes > NUL'
            dir('frontend') {
              bat 'npm ci && npm run build'
            }
            dir('admin') {
              bat 'npm ci && npm run build'
            }
          }
        }
      }
    }

    stage('Build container images') {
      steps {
        script {
          if (isUnix()) {
            sh 'docker build -f plant-milk-store-backend-full/backend/Dockerfile -t oatly-backend:$BUILD_NUMBER .'
            sh 'docker build -f frontend/Dockerfile --build-arg VITE_API_BASE_URL=/api -t oatly-frontend:$BUILD_NUMBER .'
            sh 'docker build -f admin/Dockerfile --build-arg VITE_API_BASE_URL=/api -t oatly-admin:$BUILD_NUMBER .'
          } else {
            bat 'docker build -f plant-milk-store-backend-full\\backend\\Dockerfile -t oatly-backend:%BUILD_NUMBER% .'
            bat 'docker build -f frontend\\Dockerfile --build-arg VITE_API_BASE_URL=/api -t oatly-frontend:%BUILD_NUMBER% .'
            bat 'docker build -f admin\\Dockerfile --build-arg VITE_API_BASE_URL=/api -t oatly-admin:%BUILD_NUMBER% .'
          }
        }
      }
    }

    stage('Push images') {
      when {
        expression { params.PUSH_IMAGES }
      }
      environment {
        DOCKER_CONFIG = "${WORKSPACE}/.docker-config-${BUILD_NUMBER}"
      }
      steps {
        script {
          withCredentials([
            usernamePassword(
              credentialsId: 'oatly-dockerhub',
              usernameVariable: 'REGISTRY_USERNAME',
              passwordVariable: 'REGISTRY_PASSWORD'
            )
          ]) {
            withEnv([
              "IMAGE_PREFIX=docker.io/${params.IMAGE_NAMESPACE}",
              "IMAGE_TAG=${env.BUILD_NUMBER}"
            ]) {
              if (isUnix()) {
                sh 'echo "$REGISTRY_PASSWORD" | docker login docker.io --username "$REGISTRY_USERNAME" --password-stdin'
                sh 'docker tag oatly-backend:$IMAGE_TAG $IMAGE_PREFIX/oatly-backend:$IMAGE_TAG'
                sh 'docker tag oatly-frontend:$IMAGE_TAG $IMAGE_PREFIX/oatly-frontend:$IMAGE_TAG'
                sh 'docker tag oatly-admin:$IMAGE_TAG $IMAGE_PREFIX/oatly-admin:$IMAGE_TAG'
                sh 'docker push $IMAGE_PREFIX/oatly-backend:$IMAGE_TAG'
                sh 'docker push $IMAGE_PREFIX/oatly-frontend:$IMAGE_TAG'
                sh 'docker push $IMAGE_PREFIX/oatly-admin:$IMAGE_TAG'
                sh 'docker logout docker.io'
              } else {
                bat 'powershell -NoProfile -Command "$env:REGISTRY_PASSWORD | docker login docker.io --username $env:REGISTRY_USERNAME --password-stdin"'
                bat 'docker tag oatly-backend:%IMAGE_TAG% %IMAGE_PREFIX%/oatly-backend:%IMAGE_TAG%'
                bat 'docker tag oatly-frontend:%IMAGE_TAG% %IMAGE_PREFIX%/oatly-frontend:%IMAGE_TAG%'
                bat 'docker tag oatly-admin:%IMAGE_TAG% %IMAGE_PREFIX%/oatly-admin:%IMAGE_TAG%'
                bat 'docker push %IMAGE_PREFIX%/oatly-backend:%IMAGE_TAG%'
                bat 'docker push %IMAGE_PREFIX%/oatly-frontend:%IMAGE_TAG%'
                bat 'docker push %IMAGE_PREFIX%/oatly-admin:%IMAGE_TAG%'
                bat 'docker logout docker.io'
              }
            }
          }
        }
      }
      post {
        always {
          script {
            if (isUnix()) {
              sh(script: 'docker logout docker.io', returnStatus: true)
              sh(script: 'rm -rf "$DOCKER_CONFIG"', returnStatus: true)
            } else {
              bat(script: 'docker logout docker.io', returnStatus: true)
              bat(script: 'if exist "%DOCKER_CONFIG%" rmdir /s /q "%DOCKER_CONFIG%"', returnStatus: true)
            }
          }
        }
      }
    }

    stage('Deploy to Kubernetes') {
      when {
        expression { params.DEPLOY_TO_K8S }
      }
      steps {
        script {
          withCredentials([
            file(credentialsId: 'oatly-kubeconfig', variable: 'KUBECONFIG')
          ]) {
            withEnv([
              "IMAGE_PREFIX=docker.io/${params.IMAGE_NAMESPACE}",
              "IMAGE_TAG=${env.BUILD_NUMBER}"
            ]) {
              if (isUnix()) {
                sh 'kubectl apply -k deploy/kubernetes'
                sh 'kubectl set image deployment/backend backend=$IMAGE_PREFIX/oatly-backend:$IMAGE_TAG -n oatly'
                sh 'kubectl set image deployment/frontend frontend=$IMAGE_PREFIX/oatly-frontend:$IMAGE_TAG -n oatly'
                sh 'kubectl set image deployment/admin admin=$IMAGE_PREFIX/oatly-admin:$IMAGE_TAG -n oatly'
                sh 'kubectl rollout status deployment/backend -n oatly --timeout=180s'
                sh 'kubectl rollout status deployment/frontend -n oatly --timeout=180s'
                sh 'kubectl rollout status deployment/admin -n oatly --timeout=180s'
              } else {
                bat 'kubectl apply -k deploy\\kubernetes'
                bat 'kubectl set image deployment/backend backend=%IMAGE_PREFIX%/oatly-backend:%IMAGE_TAG% -n oatly'
                bat 'kubectl set image deployment/frontend frontend=%IMAGE_PREFIX%/oatly-frontend:%IMAGE_TAG% -n oatly'
                bat 'kubectl set image deployment/admin admin=%IMAGE_PREFIX%/oatly-admin:%IMAGE_TAG% -n oatly'
                bat 'kubectl rollout status deployment/backend -n oatly --timeout=180s'
                bat 'kubectl rollout status deployment/frontend -n oatly --timeout=180s'
                bat 'kubectl rollout status deployment/admin -n oatly --timeout=180s'
              }
            }
          }
        }
      }
    }
  }
}
